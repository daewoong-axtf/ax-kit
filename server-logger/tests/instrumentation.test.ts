import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import { createInstrumentation, type Env, type ErrorContext, type Logger, type LogFields } from "../src/log.ts";

// ax-desk-fe(develop instrumentation.test.ts)와 ax-app-hub-fe(dev src/instrumentation.test.mjs)의 시험을 합쳤다.
// 두 레포의 instrumentation.ts는 같았다. 여기서는 createInstrumentation()이 만든 register · onRequestError를 본다.
// 기본 로거(log)는 찍을 때마다 process.env를 읽으므로 앞 묶음은 LOG_FORMAT=json으로 두고 console 출력 줄을 본다

const ENV_KEYS = ["LOG_FORMAT", "NEXT_RUNTIME", "K_SERVICE", "K_REVISION", "GOOGLE_CLOUD_PROJECT"];
let savedEnv: Record<string, string | undefined>;
let savedFetch: typeof fetch;

type Spy = { mock: { calls: { arguments: unknown[] }[]; callCount(): number } };
const lines = (spy: Spy) => spy.mock.calls.map((call) => JSON.parse(String(call.arguments[0])) as Record<string, any>);

const CONTEXT = {
  routerKind: "App Router",
  routePath: "/admin/tracker",
  routeType: "render",
  renderSource: "server-rendering",
  revalidateReason: undefined,
} satisfies ErrorContext;

beforeEach(() => {
  savedEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
  savedFetch = globalThis.fetch;
  for (const key of ENV_KEYS) delete process.env[key];
  process.env.LOG_FORMAT = "json";
});

afterEach(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  globalThis.fetch = savedFetch;
});

describe("onRequestError", () => {
  for (const [repo, project, path, routePath] of [
    ["ax-desk-fe", "ax-desk-dev", "/admin/tracker?q=홍길동", "/admin/tracker"],
    ["ax-app-hub-fe", "ax-app-hub-dev", "/all-apps?q=홍길동", "/(app)/all-apps"],
  ] as const) {
    test(`ERROR 한 줄에 경로(쿼리 없이) · 경로 파일 · 스택 · trace를 싣고 쿠키 · 토큰 · 쿼리는 싣지 않는다 (${repo})`, async (t) => {
      process.env.GOOGLE_CLOUD_PROJECT = project;
      const out = t.mock.method(console, "log", () => {});
      const err = t.mock.method(console, "error", () => {});
      const { onRequestError } = createInstrumentation();
      const error = Object.assign(new Error("터졌다"), { digest: "42" });
      await onRequestError(
        error,
        {
          path,
          method: "GET",
          headers: {
            cookie: "SESSION=secret-cookie",
            authorization: "Bearer secret-token",
            "x-cloud-trace-context": "105445aa7843bc8bf206b12000100000/74;o=1",
          },
        },
        { ...CONTEXT, routePath, renderType: "dynamic" },
      );

      assert.equal(out.mock.callCount(), 0);
      assert.equal(err.mock.callCount(), 1);
      assert.doesNotMatch(String(err.mock.calls[0].arguments[0]), /secret-cookie|secret-token|홍길동|q=/);
      const [entry] = lines(err);
      assert.equal(entry.severity, "ERROR");
      assert.equal(entry.message, `서버 오류 (render ${routePath}): 터졌다`);
      assert.equal(entry.path, path.split("?")[0]);
      assert.equal(entry.method, "GET");
      assert.equal(entry.routePath, routePath);
      assert.equal(entry.routeType, "render");
      assert.deepEqual(entry.error, { name: "Error", message: "터졌다", digest: "42" });
      assert.equal(entry.stack_trace, error.stack);
      assert.equal(entry["logging.googleapis.com/trace"], `projects/${project}/traces/105445aa7843bc8bf206b12000100000`);
      assert.equal(entry["logging.googleapis.com/spanId"], "000000000000004a");
    });
  }

  test("Error가 아닌 값을 던져도 문자로 남긴다", async (t) => {
    const err = t.mock.method(console, "error", () => {});
    const { onRequestError } = createInstrumentation();
    await onRequestError("문자열", { path: "/", method: "POST", headers: {} }, {
      ...CONTEXT,
      routePath: "/",
      routeType: "action",
      renderSource: "react-server-components",
    });
    const [entry] = lines(err);
    assert.equal(entry.severity, "ERROR");
    assert.equal(entry.message, "서버 오류 (action /): 문자열");
  });
});

describe("register", () => {
  test("Cloud Run이면 메타데이터 서버의 프로젝트 ID를 env에 넣고 INFO 서버 시작을 남긴다", async (t) => {
    process.env.NEXT_RUNTIME = "nodejs";
    process.env.K_SERVICE = "ax-desk-fe";
    process.env.K_REVISION = "ax-desk-fe-00001-abc";
    globalThis.fetch = async () => new Response("ax-desk-dev");
    const out = t.mock.method(console, "log", () => {});

    await createInstrumentation().register();

    assert.equal(process.env.GOOGLE_CLOUD_PROJECT, "ax-desk-dev");
    const all = lines(out);
    assert.equal(all.length, 1);
    assert.equal(all[0].severity, "INFO");
    assert.equal(all[0].message, "서버 시작");
    assert.equal(all[0].revision, "ax-desk-fe-00001-abc");
    assert.equal(all[0].traceProject, "found");
  });

  test("프로젝트 ID를 못 읽으면 traceProject: missing", async (t) => {
    process.env.NEXT_RUNTIME = "nodejs";
    process.env.K_SERVICE = "apphub-fe";
    globalThis.fetch = async () => Promise.reject(new Error("no metadata"));
    const out = t.mock.method(console, "log", () => {});

    await createInstrumentation().register();

    assert.equal(lines(out)[0].message, "서버 시작");
    assert.equal(lines(out)[0].traceProject, "missing");
  });

  test("로컬(K_SERVICE 없음)에서는 아무것도 찍지 않고 메타데이터 서버도 부르지 않는다", async (t) => {
    process.env.NEXT_RUNTIME = "nodejs";
    const fetchFn = t.mock.fn(fetch);
    globalThis.fetch = fetchFn;
    const out = t.mock.method(console, "log", () => {});

    await createInstrumentation().register();

    assert.equal(fetchFn.mock.callCount(), 0);
    assert.equal(out.mock.callCount(), 0);
  });
});

describe("createInstrumentation 옵션 (공통 패키지)", () => {
  function recorder() {
    const calls: { level: keyof Logger; message: string; fields?: LogFields }[] = [];
    const logger = Object.fromEntries(
      (["debug", "info", "warn", "error", "critical"] as const).map((level) => [
        level,
        (message: string, fields?: LogFields) => calls.push({ level, message, fields }),
      ]),
    ) as unknown as Logger;
    return { logger, calls };
  }

  test("Edge 런타임(NEXT_RUNTIME≠nodejs)에서는 아무것도 하지 않는다", async (t) => {
    const fetchFn = t.mock.fn(async () => new Response("p"));
    const { logger, calls } = recorder();
    for (const NEXT_RUNTIME of ["edge", undefined]) {
      const env: Env = { NEXT_RUNTIME, K_SERVICE: "s" };
      await createInstrumentation({ env, fetch: fetchFn, logger }).register();
      assert.equal(env.GOOGLE_CLOUD_PROJECT, undefined);
    }
    assert.equal(fetchFn.mock.callCount(), 0);
    assert.equal(calls.length, 0);
  });

  test("env · fetch · logger를 받는다 (process.env를 건드리지 않는다)", async (t) => {
    const fetchFn = t.mock.fn(async () => new Response("ax-app-hub-dev\n"));
    const { logger, calls } = recorder();
    const env: Env = { NEXT_RUNTIME: "nodejs", K_SERVICE: "apphub-fe", K_REVISION: "apphub-fe-00002-xyz" };

    await createInstrumentation({ env, fetch: fetchFn, logger }).register();

    assert.equal(env.GOOGLE_CLOUD_PROJECT, "ax-app-hub-dev");
    assert.equal(process.env.GOOGLE_CLOUD_PROJECT, undefined);
    assert.deepEqual(calls, [
      { level: "info", message: "서버 시작", fields: { revision: "apphub-fe-00002-xyz", traceProject: "found" } },
    ]);
  });

  test("GOOGLE_CLOUD_PROJECT가 이미 있으면 메타데이터 서버를 부르지 않고 덮지 않는다", async (t) => {
    const fetchFn = t.mock.fn(async () => new Response("other"));
    const { logger, calls } = recorder();
    const env: Env = { NEXT_RUNTIME: "nodejs", K_SERVICE: "s", GOOGLE_CLOUD_PROJECT: "given" };

    await createInstrumentation({ env, fetch: fetchFn, logger }).register();

    assert.equal(fetchFn.mock.callCount(), 0);
    assert.equal(env.GOOGLE_CLOUD_PROJECT, "given");
    assert.equal(calls[0].fields?.traceProject, "found");
  });

  test("onRequestError는 받은 logger의 error로 남기고, 요청 머리는 fields에 넣지 않는다", () => {
    const { logger, calls } = recorder();
    createInstrumentation({ logger }).onRequestError(
      new Error("x"),
      { path: "/a?b=c", method: "GET", headers: { cookie: "SESSION=LEAK" } },
      { ...CONTEXT, routePath: "/a", routeType: "route" },
    );
    assert.equal(calls.length, 1);
    assert.equal(calls[0].level, "error");
    assert.equal(calls[0].message, "서버 오류 (route /a): x");
    assert.equal(calls[0].fields?.path, "/a");
    assert.doesNotMatch(JSON.stringify(calls[0].fields), /LEAK|cookie/);
  });
});
