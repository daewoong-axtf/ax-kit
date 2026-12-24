import assert from "node:assert/strict";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

// 두 FE 레포는 output: "standalone"으로 빌드해 `node server.js`로 운영한다(Dockerfile CMD).
// next start · next dev는 실행 중에 process.env.NEXT_RUNTIME을 채우지만 standalone server.js는 채우지 않는다.
// 그래서 register()가 빌드 때 치환되는 process.env.NEXT_RUNTIME을 읽는지는 실제 standalone 빌드로만 확인된다 (PR #101 리뷰 B-1).
// fixtures/standalone에 src/log.ts를 복사해 next build → .next/standalone의 server.js를 NEXT_RUNTIME 없이 띄워 출력 줄을 본다

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const APP = join(ROOT, "fixtures/standalone");
const NEXT_BIN = join(ROOT, "node_modules/next/dist/bin/next");
const TRACE = "105445aa7843bc8bf206b12000100000";

type Entry = Record<string, any>;

function findServer(dir: string): string | undefined {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules") continue;
    const path = join(dir, name);
    if (name === "server.js" && existsSync(join(dir, ".next"))) return path;
    if (statSync(path).isDirectory()) {
      const found = findServer(path);
      if (found) return found;
    }
  }
  return undefined;
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => (typeof address === "object" && address ? resolve(address.port) : reject(new Error("포트 없음"))));
    });
  });
}

interface Running {
  child: ChildProcess;
  port: number;
  out: () => string;
  err: () => string;
}

async function startServer(serverJs: string, extraEnv: Record<string, string>): Promise<Running> {
  const port = await freePort();
  const env: Record<string, string | undefined> = { ...process.env, ...extraEnv, PORT: String(port), HOSTNAME: "127.0.0.1" };
  // 운영(Cloud Run 컨테이너)과 같게: NEXT_RUNTIME은 없고, LOG_FORMAT도 없이 K_SERVICE로 JSON을 고른다
  for (const key of ["NEXT_RUNTIME", "LOG_FORMAT", "GOOGLE_CLOUD_PROJECT", "NODE_OPTIONS"]) {
    if (!(key in extraEnv)) delete env[key];
  }
  let out = "";
  let err = "";
  const child = spawn(process.execPath, [serverJs], { cwd: dirname(serverJs), env, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout?.on("data", (chunk) => (out += chunk));
  child.stderr?.on("data", (chunk) => (err += chunk));
  const deadline = Date.now() + 30_000;
  for (;;) {
    if (child.exitCode !== null) throw new Error(`server.js가 끝났다 (${child.exitCode})\n${out}\n${err}`);
    try {
      await fetch(`http://127.0.0.1:${port}/`);
      break;
    } catch {
      if (Date.now() > deadline) throw new Error(`server.js가 30초 안에 뜨지 않았다\n${out}\n${err}`);
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  return { child, port, out: () => out, err: () => err };
}

async function stop(running: Running) {
  if (running.child.exitCode !== null) return;
  const exited = new Promise((r) => running.child.once("exit", r));
  running.child.kill("SIGTERM");
  await exited;
}

/** 출력에서 JSON 줄만 (Next.js의 ⨯ Error 텍스트 · 시작 안내는 뺀다) */
function jsonLines(text: string): Entry[] {
  return text
    .split("\n")
    .filter((line) => line.startsWith("{"))
    .map((line) => JSON.parse(line) as Entry);
}

/** register()가 끝나 서버 시작 줄이 나올 때까지 (첫 요청 전에 나오지만 메타데이터 조회는 1초까지 걸린다) */
async function waitFor(running: Running, pick: (r: Running) => string, pattern: RegExp, ms = 5_000) {
  const deadline = Date.now() + ms;
  while (!pattern.test(pick(running)) && Date.now() < deadline) await new Promise((r) => setTimeout(r, 100));
}

describe("standalone(node server.js) — 두 FE 레포의 운영 방식", { timeout: 300_000 }, () => {
  let serverJs: string;

  before(() => {
    rmSync(join(APP, ".next"), { recursive: true, force: true });
    copyFileSync(join(ROOT, "src/log.ts"), join(APP, "lib/server/ax-server-logger.ts"));
    const env: Record<string, string | undefined> = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
    delete env.NEXT_RUNTIME;
    execFileSync(process.execPath, [NEXT_BIN, "build"], { cwd: APP, env, stdio: ["ignore", "pipe", "pipe"], timeout: 240_000 });
    const found = findServer(join(APP, ".next/standalone"));
    assert.ok(found, ".next/standalone에 server.js가 없다");
    serverJs = found;
  });

  after(() => {
    rmSync(join(APP, ".next"), { recursive: true, force: true });
  });

  test("빌드한 instrumentation에서 process.env.NEXT_RUNTIME이 \"nodejs\"로 바뀌었다", () => {
    const chunks = join(dirname(serverJs), ".next/server");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (name.endsWith(".js")) files.push(path);
      }
    };
    walk(chunks);
    // 서버 시작 줄을 남기는 청크(register가 든 청크)만 본다. 한글은 빌드 결과에서 \uXXXX로 바뀔 수 있어 둘 다 찾는다
    const marks = ["서버 시작", "\\uC11C\\uBC84 \\uC2DC\\uC791", "\\uc11c\\ubc84 \\uc2dc\\uc791"];
    const withRegister = files.map((f) => readFileSync(f, "utf8")).filter((text) => marks.some((m) => text.includes(m)));
    assert.ok(withRegister.length > 0, "빌드 결과에 register 코드가 없다");
    for (const text of withRegister) {
      assert.doesNotMatch(text, /process\.env\.NEXT_RUNTIME/, "치환되지 않은 process.env.NEXT_RUNTIME이 남아 있다");
    }
  });

  test("GOOGLE_CLOUD_PROJECT가 없으면 메타데이터 서버를 불러 보고 INFO 서버 시작(traceProject: missing)을 남긴다", async () => {
    const running = await startServer(serverJs, { K_SERVICE: "smoke-fe", K_REVISION: "smoke-fe-00001-abc" });
    try {
      await waitFor(running, (r) => r.out(), /서버 시작/);
      const start = jsonLines(running.out()).filter((e) => e.message === "서버 시작");
      assert.equal(start.length, 1, `서버 시작 줄이 없다 — register()가 standalone에서 돌지 않았다\n${running.out()}`);
      assert.equal(start[0].severity, "INFO");
      assert.equal(start[0].revision, "smoke-fe-00001-abc");
      assert.equal(start[0].traceProject, "missing");
    } finally {
      await stop(running);
    }
  });

  test("프로젝트 ID가 있으면 서버 시작(found)과 trace 칸이 붙은 ERROR 줄을 남기고, 쿠키 · 토큰 · 쿼리 · 메일은 싣지 않는다", async () => {
    const running = await startServer(serverJs, {
      K_SERVICE: "smoke-fe",
      K_REVISION: "smoke-fe-00002-def",
      GOOGLE_CLOUD_PROJECT: "demo-proj",
    });
    try {
      await waitFor(running, (r) => r.out(), /서버 시작/);
      const render = await fetch(`http://127.0.0.1:${running.port}/boom?q=%ED%99%8D%EA%B8%B8%EB%8F%99`, {
        headers: {
          cookie: "SESSION=LEAK-COOKIE",
          authorization: "Bearer LEAK-TOKEN",
          "x-cloud-trace-context": `${TRACE}/74;o=1`,
        },
      });
      assert.equal(render.status, 500);
      const route = await fetch(`http://127.0.0.1:${running.port}/api/boom?token=LEAK-QUERY`, {
        headers: { traceparent: "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01" },
      });
      assert.equal(route.status, 500);
      await waitFor(running, (r) => r.err(), /route 터짐[\s\S]*"severity":"ERROR"|"severity":"ERROR"[\s\S]*"severity":"ERROR"/);

      const start = jsonLines(running.out()).find((e) => e.message === "서버 시작");
      assert.equal(start?.traceProject, "found");

      const lines = jsonLines(running.err());
      const renderError = lines.find((e) => e.severity === "ERROR" && e.routeType === "render");
      assert.ok(renderError, `렌더 오류 ERROR 줄이 없다\n${running.err()}`);
      assert.equal(renderError.path, "/boom");
      assert.equal(renderError.routePath, "/boom");
      assert.equal(renderError["logging.googleapis.com/trace"], `projects/demo-proj/traces/${TRACE}`);
      assert.equal(renderError["logging.googleapis.com/spanId"], "000000000000004a");
      assert.equal(renderError.error.message, "렌더 터짐");
      assert.ok(String(renderError.stack_trace).includes("렌더 터짐"));

      const routeError = lines.find((e) => e.severity === "ERROR" && e.routeType === "route");
      assert.ok(routeError, `Route Handler 오류 ERROR 줄이 없다\n${running.err()}`);
      assert.equal(routeError.path, "/api/boom");
      assert.equal(routeError["logging.googleapis.com/trace"], "projects/demo-proj/traces/0af7651916cd43dd8448eb211c80319c");

      const warning = lines.find((e) => e.severity === "WARNING");
      assert.deepEqual(
        { userMail: warning?.userMail, callback: warning?.callback },
        { userMail: "<REDACTED>", callback: "https://example.com/cb" },
      );

      const all = running.out() + running.err();
      assert.doesNotMatch(all, /LEAK-|홍길동|%ED%99%8D/);
    } finally {
      await stop(running);
    }
  });
});
