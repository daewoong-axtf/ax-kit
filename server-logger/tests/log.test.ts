import assert from "node:assert/strict";
import { describe, mock, test } from "node:test";
import {
  DEFAULT_SECRET_KEY,
  createLogger,
  createServerLogger,
  loadProjectId,
  log,
  pickFormat,
  requestErrorFields,
  setProjectId,
  traceFields,
  type Env,
  type LoggerOptions,
} from "../src/log.ts";

// ax-desk-fe(develop lib/server/log.test.ts, vitest)와 ax-app-hub-fe(dev src/lib/server/log.test.mjs, node:test)의
// 시험을 합쳤다. 두 레포에서 온 시험은 이름을 그대로 두고, 여기서 더한 시험은 「공통 패키지」 묶음에 둔다

type Entry = Record<string, any>;

function jsonLogger(projectId?: string, options: Partial<LoggerOptions> = {}) {
  const out: string[] = [];
  const err: string[] = [];
  const logger = createLogger({
    format: "json",
    projectId: () => projectId,
    sink: { out: (line) => out.push(line), err: (line) => err.push(line) },
    now: () => new Date("2026-11-25T01:02:03.456Z"),
    ...options,
  });
  const entries = () => [...out, ...err].map((line) => JSON.parse(line) as Entry);
  return { logger, out, err, entries };
}

const callArgs = (spy: { mock: { calls: { arguments: unknown[] }[] } }, i = 0) => spy.mock.calls[i].arguments;

describe("pickFormat", () => {
  test("Cloud Run(K_SERVICE)이면 JSON", () => {
    assert.equal(pickFormat({ K_SERVICE: "ax-desk-fe" }), "json");
  });
  test("로컬(next dev · next build · 테스트)은 읽기 쉬운 출력", () => {
    assert.equal(pickFormat({}), "pretty");
    assert.equal(pickFormat({ NODE_ENV: "production" }), "pretty");
  });
  test("LOG_FORMAT으로 고를 수 있다", () => {
    assert.equal(pickFormat({ LOG_FORMAT: "json" }), "json");
    assert.equal(pickFormat({ K_SERVICE: "ax-desk-fe", LOG_FORMAT: "pretty" }), "pretty");
  });
});

describe("JSON 형식", () => {
  test("한 줄 JSON에 severity · message · time을 싣는다", () => {
    const { logger, out } = jsonLogger();
    logger.info("서버 준비");
    assert.equal(out.length, 1);
    assert.ok(!out[0].includes("\n"));
    assert.deepEqual(JSON.parse(out[0]), { severity: "INFO", message: "서버 준비", time: "2026-11-25T01:02:03.456Z" });
  });

  for (const [method, severity, stream] of [
    ["debug", "DEBUG", "out"],
    ["info", "INFO", "out"],
    ["warn", "WARNING", "err"],
    ["error", "ERROR", "err"],
    ["critical", "CRITICAL", "err"],
  ] as const) {
    test(`${method} → severity ${severity} (${stream})`, () => {
      const { logger, out, err } = jsonLogger();
      logger[method]("m");
      const lines = stream === "out" ? out : err;
      assert.equal(lines.length, 1);
      assert.equal(out.length + err.length, 1);
      assert.equal(JSON.parse(lines[0]).severity, severity);
    });
  }

  test("오류는 스택을 stack_trace에 싣는다 (Error Reporting이 읽는 칸)", () => {
    const { logger, err, entries } = jsonLogger();
    const error = new Error("터졌다");
    logger.error("렌더 실패", { error });
    const [entry] = entries();
    assert.equal(entry.stack_trace, error.stack);
    assert.deepEqual(entry.error, { name: "Error", message: "터졌다" });
    assert.ok(String(entry.stack_trace).includes("\n"));
    assert.ok(!err[0].includes("\n")); // 줄바꿈은 JSON 안에서 이스케이프된다
  });

  test("Error가 아닌 값을 던져도 문자로 싣는다", () => {
    const { logger, entries } = jsonLogger();
    logger.error("렌더 실패", { error: "문자열 오류" });
    assert.deepEqual(entries()[0].error, { message: "문자열 오류" });
    assert.equal(entries()[0].stack_trace, undefined);
  });

  test("digest가 있으면 싣는다", () => {
    const { logger, entries } = jsonLogger();
    logger.error("렌더 실패", { error: Object.assign(new Error("x"), { digest: "123" }) });
    assert.equal(entries()[0].error.digest, "123");
  });

  test("토큰 · 쿠키 · 비밀번호 · 접속 키 · 메일 같은 칸은 값을 가린다", () => {
    const { logger, entries } = jsonLogger();
    logger.warn("요청", {
      path: "/api",
      authorization: "Bearer abc",
      accessToken: "abc",
      accessKey: "abc",
      cookie: "SESSION=abc",
      password: "pw",
      clientSecret: "s",
      email: "abc@example.com",
      ownerEmail: "abc@example.com",
      nested: { refresh_token: "abc", ok: 1 },
    });
    const entry = entries()[0];
    assert.equal(entry.path, "/api");
    for (const key of ["authorization", "accessToken", "accessKey", "cookie", "password", "clientSecret", "email", "ownerEmail"]) {
      assert.equal(entry[key], "<REDACTED>", key);
    }
    assert.deepEqual(entry.nested, { refresh_token: "<REDACTED>", ok: 1 });
    assert.ok(!JSON.stringify(entry).includes("abc"));
  });

  test("직렬화할 수 없는 값(순환)이 있어도 한 줄을 남긴다", () => {
    const { logger, entries } = jsonLogger();
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    logger.info("순환", { loop });
    assert.equal(entries()[0].severity, "INFO");
    assert.equal(entries()[0].message, "순환");
  });

  test("trace를 주면 Cloud Logging trace 칸으로 싣는다", () => {
    const { logger, entries } = jsonLogger("ax-desk-dev");
    logger.error("x", { trace: { traceId: "105445aa7843bc8bf206b12000100000", spanId: "000000000000004a", sampled: true } });
    const entry = entries()[0];
    assert.equal(entry["logging.googleapis.com/trace"], "projects/ax-desk-dev/traces/105445aa7843bc8bf206b12000100000");
    assert.equal(entry["logging.googleapis.com/spanId"], "000000000000004a");
    assert.equal(entry["logging.googleapis.com/trace_sampled"], true);
    assert.equal(entry.trace, undefined);
  });

  test("프로젝트 ID를 모르면 trace 칸을 싣지 않는다", () => {
    const { logger, entries } = jsonLogger(undefined);
    logger.error("x", { trace: { traceId: "105445aa7843bc8bf206b12000100000" } });
    assert.ok(!Object.keys(entries()[0]).some((k) => k.startsWith("logging.googleapis.com/")));
  });
});

describe("pretty 형식", () => {
  test("severity에 맞는 console 메서드로 사람이 읽는 글을 찍는다", (t) => {
    const warn = t.mock.method(console, "warn", () => {});
    const info = t.mock.method(console, "info", () => {});
    const logger = createLogger({ format: "pretty" });
    logger.warn("[guide] 원격 조회 실패");
    logger.info("준비", { path: "/" });
    assert.deepEqual(callArgs(warn), ["[guide] 원격 조회 실패"]);
    assert.deepEqual(callArgs(info), ["준비", { path: "/" }]);
  });

  test("비밀 칸을 가리고 Error는 그대로 둔다(스택이 보이게)", (t) => {
    const error = t.mock.method(console, "error", () => {});
    const boom = new Error("x");
    createLogger({ format: "pretty" }).error("실패", { cookie: "SESSION=abc", error: boom });
    assert.deepEqual(callArgs(error), ["실패", { cookie: "<REDACTED>", error: boom }]);
  });
});

describe("traceFields", () => {
  test("x-cloud-trace-context를 읽는다 (span은 10진수 → 16자리 16진수)", () => {
    assert.deepEqual(traceFields({ "x-cloud-trace-context": "105445aa7843bc8bf206b12000100000/74;o=1" }), {
      traceId: "105445aa7843bc8bf206b12000100000",
      spanId: "000000000000004a",
      sampled: true,
    });
  });
  test("span이 없거나 o=0이어도 trace는 읽는다", () => {
    assert.deepEqual(traceFields({ "x-cloud-trace-context": "105445aa7843bc8bf206b12000100000" }), {
      traceId: "105445aa7843bc8bf206b12000100000",
    });
    assert.equal(traceFields({ "x-cloud-trace-context": "105445aa7843bc8bf206b12000100000/1;o=0" })?.sampled, false);
  });
  test("traceparent(W3C)도 읽는다", () => {
    assert.deepEqual(traceFields({ traceparent: "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01" }), {
      traceId: "0af7651916cd43dd8448eb211c80319c",
      spanId: "b7ad6b7169203331",
      sampled: true,
    });
  });
  test("형식이 틀리거나 없으면 undefined", () => {
    assert.equal(traceFields({}), undefined);
    assert.equal(traceFields({ "x-cloud-trace-context": "not-a-trace" }), undefined);
    assert.equal(traceFields({ traceparent: "garbage" }), undefined);
  });
  test("u64를 넘는 span도 16자리 spanId", () => {
    const trace = traceFields({ "x-cloud-trace-context": "105445aa7843bc8bf206b12000100000/18446744073709551617;o=1" });
    assert.equal(trace?.spanId, "0000000000000001");
  });
});

describe("requestErrorFields", () => {
  for (const [repo, path, routePath, name] of [
    ["ax-desk-fe", "/my/proposals/1?name=홍길동", "/my/proposals/[id]", "/my/proposals/1"],
    ["ax-app-hub-fe", "/apps/1?q=홍길동", "/(app)/apps/[appId]", "/apps/1"],
  ] as const) {
    test(`경로는 쿼리를 빼고, 머리(쿠키 · 토큰)는 싣지 않는다 (${repo})`, () => {
      const fields = requestErrorFields(
        new Error("x"),
        {
          path,
          method: "GET",
          headers: { cookie: "SESSION=abc", authorization: "Bearer abc", "x-cloud-trace-context": "105445aa7843bc8bf206b12000100000/1;o=1" },
        },
        { routerKind: "App Router", routePath, routeType: "render", renderSource: "server-rendering" },
      );
      assert.equal(fields.path, name);
      assert.equal(fields.method, "GET");
      assert.equal(fields.routePath, routePath);
      assert.equal(fields.routeType, "render");
      assert.equal(fields.renderSource, "server-rendering");
      assert.equal(fields.trace?.traceId, "105445aa7843bc8bf206b12000100000");
      assert.doesNotMatch(JSON.stringify(fields), /SESSION|Bearer|홍길동/);
    });
  }
});

describe("loadProjectId", () => {
  test("GOOGLE_CLOUD_PROJECT가 있으면 그것을 쓴다", async () => {
    const fetchFn = mock.fn(fetch);
    assert.equal(await loadProjectId({ GOOGLE_CLOUD_PROJECT: "p1", K_SERVICE: "s" }, fetchFn), "p1");
    assert.equal(fetchFn.mock.callCount(), 0);
  });
  test("Cloud Run이 아니면 메타데이터 서버를 부르지 않는다", async () => {
    const fetchFn = mock.fn(fetch);
    assert.equal(await loadProjectId({}, fetchFn), undefined);
    assert.equal(fetchFn.mock.callCount(), 0);
  });
  test("Cloud Run이면 메타데이터 서버에서 읽는다", async () => {
    const fetchFn = mock.fn(async (..._args: Parameters<typeof fetch>) => new Response("ax-desk-dev\n"));
    assert.equal(await loadProjectId({ K_SERVICE: "s" }, fetchFn), "ax-desk-dev");
    const [url, init] = fetchFn.mock.calls[0].arguments;
    assert.equal(url, "http://metadata.google.internal/computeMetadata/v1/project/project-id");
    assert.deepEqual(init?.headers, { "Metadata-Flavor": "Google" });
    assert.ok(init?.signal instanceof AbortSignal, "1초 제한 신호를 준다");
  });
  test("메타데이터 서버가 실패하면 undefined (throw하지 않는다)", async () => {
    assert.equal(await loadProjectId({ K_SERVICE: "s" }, async () => Promise.reject(new Error("x"))), undefined);
    assert.equal(await loadProjectId({ K_SERVICE: "s" }, async () => new Response("", { status: 404 })), undefined);
  });
});

describe("리뷰 반영 (ax-desk-fe #103 · #104 사후 리뷰)", () => {
  test("fields의 severity · message · time · trace 칸이 로거가 쓴 값을 덮지 못한다", () => {
    const { logger, entries } = jsonLogger("p");
    logger.error("진짜", {
      severity: "DEBUG",
      message: "덮어씀",
      time: "x",
      stack_trace: "가짜",
      httpRequest: { status: 200 },
      "logging.googleapis.com/trace": "projects/other/traces/x",
      route: "/a",
    });
    const entry = entries()[0];
    assert.equal(entry.severity, "ERROR");
    assert.equal(entry.message, "진짜");
    assert.equal(entry.time, "2026-11-25T01:02:03.456Z");
    assert.equal(entry.route, "/a");
    assert.equal(entry.stack_trace, undefined);
    assert.equal(entry.httpRequest, undefined);
    assert.equal(entry["logging.googleapis.com/trace"], undefined);
  });

  test("Date · URL은 toJSON대로, 칸 안의 Error는 이름 · 메시지로 싣는다", () => {
    const { logger, entries } = jsonLogger();
    logger.info("값", { at: new Date("2026-11-25T00:00:00Z"), url: new URL("https://example.com/a"), inner: new Error("안") });
    const entry = entries()[0];
    assert.equal(entry.at, "2026-11-25T00:00:00.000Z");
    assert.equal(entry.url, "https://example.com/a");
    assert.deepEqual(entry.inner, { name: "Error", message: "안" });
  });

  test("error.cause를 두 단계까지 싣는다", () => {
    const { logger, entries } = jsonLogger();
    const root = new Error("3", { cause: new Error("4") });
    logger.error("감싼 오류", { error: new Error("1", { cause: new Error("2", { cause: root }) }) });
    assert.deepEqual(entries()[0].error, {
      name: "Error",
      message: "1",
      cause: { name: "Error", message: "2", cause: { name: "Error", message: "3" } },
    });
  });

  test("너무 깊은 칸은 잘라서 가리지 못한 값이 새지 않는다", () => {
    const { logger, out } = jsonLogger();
    logger.info("깊음", { a: { b: { c: { d: { e: { f: { g: { password: "LEAK", token: "LEAK" } } } } } } } });
    assert.ok(!out[0].includes("LEAK"));
    assert.ok(out[0].includes("<TRUNCATED>"));
  });

  test("BigInt처럼 JSON으로 못 바꾸는 값이 있어도 한 줄을 남긴다", () => {
    const { logger, entries } = jsonLogger();
    logger.warn("큰 수", { n: BigInt(1) });
    assert.equal(entries()[0].severity, "WARNING");
    assert.equal(entries()[0].message, "큰 수");
  });

  test("기본 sink: INFO는 console.log(stdout), WARNING 이상은 console.error(stderr)", (t) => {
    const logSpy = t.mock.method(console, "log", () => {});
    const errSpy = t.mock.method(console, "error", () => {});
    const logger = createLogger({ format: "json" });
    logger.info("a");
    logger.warn("b");
    assert.equal(logSpy.mock.callCount(), 1);
    assert.equal(errSpy.mock.callCount(), 1);
    assert.equal(JSON.parse(String(callArgs(logSpy)[0])).message, "a");
    assert.equal(JSON.parse(String(callArgs(errSpy)[0])).message, "b");
  });
});

describe("리뷰 반영 (ax-desk-fe #106)", () => {
  test("toJSON이 없는 클래스 인스턴스 안의 비밀 칸도 가린다", () => {
    class Session {
      accessToken = "LEAK1";
      user = "u1";
    }
    const { logger, out, entries } = jsonLogger();
    logger.info("x", { s: new Session() });
    assert.ok(!out[0].includes("LEAK1"));
    assert.deepEqual(entries()[0].s, { accessToken: "<REDACTED>", user: "u1" });
  });

  test("Map · URLSearchParams는 {}로 두어 새지 않는다", () => {
    const { logger, out } = jsonLogger();
    logger.info("x", { m: new Map([["token", "LEAK2"]]), q: new URLSearchParams("token=LEAK3") });
    assert.doesNotMatch(out[0], /LEAK2|LEAK3/);
  });

  test("Error가 아닌 cause는 가린 값 그대로 싣는다", () => {
    const { logger, err, entries } = jsonLogger();
    logger.error("감싼 오류", { error: new Error("o", { cause: { code: "E1", token: "LEAK4" } }) });
    assert.deepEqual(entries()[0].error, { name: "Error", message: "o", cause: { code: "E1", token: "<REDACTED>" } });
    assert.equal(err.length, 1);
    assert.doesNotMatch(err[0], /\[object Object\]|LEAK4/);
  });
});

describe("공통 패키지", () => {
  test("머리 · 키 이름의 여러 모양을 가린다 (대소문자 · 하이픈 · 밑줄 · 복수형)", () => {
    const keys = [
      "Authorization",
      "Set-Cookie",
      "x-api-key",
      "API_KEY",
      "apiKey",
      "access_key",
      "AWS_ACCESS_KEY_ID",
      "sessionId",
      "credentials",
      "e-mail",
      "userEmail",
      "id_token",
      "PASSWD",
      "client_secret",
    ];
    const { logger, out, entries } = jsonLogger();
    logger.info("x", Object.fromEntries(keys.map((key) => [key, "LEAK"])));
    assert.doesNotMatch(out[0], /LEAK/);
    for (const key of keys) assert.equal(entries()[0][key], "<REDACTED>", key);
  });

  test("이름 · 경로 · 상태처럼 비밀이 아닌 칸은 그대로 싣는다", () => {
    const { logger, entries } = jsonLogger();
    logger.info("x", { guide: "coding", path: "/a", status: 500, userId: 7, keyword: "k", monkey: "m" });
    assert.deepEqual(
      { ...entries()[0], severity: undefined, message: undefined, time: undefined },
      { guide: "coding", path: "/a", status: 500, userId: 7, keyword: "k", monkey: "m", severity: undefined, message: undefined, time: undefined },
    );
  });

  test("배열 안 객체의 비밀 칸도 가린다", () => {
    const { logger, out, entries } = jsonLogger();
    logger.info("x", { items: [{ id: 1, token: "LEAK" }, "plain", [{ password: "LEAK" }]] });
    assert.doesNotMatch(out[0], /LEAK/);
    assert.deepEqual(entries()[0].items, [{ id: 1, token: "<REDACTED>" }, "plain", [{ password: "<REDACTED>" }]]);
  });

  test("비밀 칸 이름이면 객체 · 배열 값도 통째로 가린다", () => {
    const { logger, out, entries } = jsonLogger();
    logger.info("x", { session: { id: "LEAK", user: "u" }, cookies: ["a=LEAK"] });
    assert.doesNotMatch(out[0], /LEAK/);
    assert.equal(entries()[0].session, "<REDACTED>");
    assert.equal(entries()[0].cookies, "<REDACTED>");
  });

  test("secretKeys를 주면 가리는 칸 이름을 바꾼다 (ax-desk-fe 예전 규칙: 메일 · 접속 키는 싣는다)", () => {
    const DESK_BEFORE = /authorization|cookie|token|secret|password|passwd|api[-_]?key|credential|session/i;
    const { logger, entries } = jsonLogger(undefined, { secretKeys: DESK_BEFORE });
    logger.info("x", { email: "a@example.com", accessKey: "k", token: "LEAK" });
    assert.equal(entries()[0].email, "a@example.com");
    assert.equal(entries()[0].accessKey, "k");
    assert.equal(entries()[0].token, "<REDACTED>");
  });

  test("기본 규칙에 칸 이름을 더할 수 있다", () => {
    const { logger, out, entries } = jsonLogger(undefined, {
      secretKeys: new RegExp(`${DEFAULT_SECRET_KEY.source}|employee[-_]?no|phone`, "i"),
    });
    logger.info("x", { employeeNo: "LEAK", phone: "LEAK", token: "LEAK", email: "LEAK", path: "/" });
    assert.doesNotMatch(out[0], /LEAK/);
    assert.equal(entries()[0].path, "/");
  });

  test("secretKeys에 g 깃발이 있어도 같은 칸 이름을 번갈아 놓치지 않는다", () => {
    const { logger, out } = jsonLogger(undefined, { secretKeys: /token/gi });
    logger.info("x", { a: { token: "LEAK" }, b: { token: "LEAK" }, c: { token: "LEAK" } });
    logger.info("y", { token: "LEAK" });
    assert.doesNotMatch(out.join("\n"), /LEAK/);
  });

  test("secretKeys는 pretty 형식과 오류 cause에도 쓴다", (t) => {
    const info = t.mock.method(console, "info", () => {});
    createLogger({ format: "pretty", secretKeys: /employee/i }).info("x", { employee: "LEAK", token: "t" });
    assert.deepEqual(callArgs(info), ["x", { employee: "<REDACTED>", token: "t" }]);

    const { logger, err } = jsonLogger(undefined, { secretKeys: /employee/i });
    logger.error("x", { error: new Error("o", { cause: { employee: "LEAK" } }) });
    assert.doesNotMatch(err[0], /LEAK/);
  });

  test("오류 cause에 JSON으로 못 바꾸는 값(BigInt)이 있어도 throw하지 않고 한 줄을 남긴다", () => {
    const { logger, err, entries } = jsonLogger();
    const error = new Error("o", { cause: { n: BigInt(1) } });
    assert.doesNotThrow(() => logger.error("감싼 오류", { error, extra: BigInt(2) }));
    assert.equal(err.length, 1);
    assert.equal(entries()[0].severity, "ERROR");
    assert.equal(entries()[0].stack_trace, error.stack);
  });

  test("time은 now()의 ISO 문자열이다", () => {
    const { logger, entries } = jsonLogger(undefined, { now: () => new Date(0) });
    logger.info("x");
    assert.equal(entries()[0].time, "1970-01-01T00:00:00.000Z");
  });

  test("format을 함수로 주면 찍을 때마다 다시 고른다", (t) => {
    t.mock.method(console, "info", () => {});
    let format: "json" | "pretty" = "pretty";
    const out: string[] = [];
    const logger = createLogger({ format: () => format, sink: { out: (line) => out.push(line), err: () => {} } });
    logger.info("a");
    format = "json";
    logger.info("b");
    assert.equal(out.length, 1);
    assert.equal(JSON.parse(out[0]).message, "b");
  });

  test("requestErrorFields는 # 뒤도 뺀다", () => {
    const fields = requestErrorFields(new Error("x"), { path: "/a#홍길동", method: "GET", headers: {} }, {});
    assert.equal(fields.path, "/a");
  });

  test("traceFields는 머리 값이 배열이면 첫 값을 읽고, 앞뒤 공백을 무시한다", () => {
    assert.deepEqual(traceFields({ "x-cloud-trace-context": [" 105445AA7843BC8BF206B12000100000 ", "x"] }), {
      traceId: "105445aa7843bc8bf206b12000100000",
    });
  });
});

describe("createServerLogger · log", () => {
  test("형식 · 프로젝트 ID는 찍을 때마다 env에서 읽는다", (t) => {
    const out = t.mock.method(console, "log", () => {});
    t.mock.method(console, "info", () => {});
    const env: Env = {};
    const logger = createServerLogger({ env });
    logger.info("로컬", { trace: { traceId: "105445aa7843bc8bf206b12000100000" } });
    assert.equal(out.mock.callCount(), 0, "로컬은 pretty(console.info)");

    env.K_SERVICE = "ax-desk-fe";
    env.GOOGLE_CLOUD_PROJECT = "ax-desk-dev";
    logger.info("Cloud Run", { trace: { traceId: "105445aa7843bc8bf206b12000100000" } });
    const entry = JSON.parse(String(callArgs(out)[0]));
    assert.equal(entry.message, "Cloud Run");
    assert.equal(entry["logging.googleapis.com/trace"], "projects/ax-desk-dev/traces/105445aa7843bc8bf206b12000100000");
  });

  test("GOOGLE_CLOUD_PROJECT가 빈 문자열이면 trace 칸을 싣지 않는다", (t) => {
    const out = t.mock.method(console, "log", () => {});
    createServerLogger({ env: { LOG_FORMAT: "json", GOOGLE_CLOUD_PROJECT: "" } }).info("x", {
      trace: { traceId: "105445aa7843bc8bf206b12000100000" },
    });
    assert.ok(!String(callArgs(out)[0]).includes("logging.googleapis.com/trace"));
  });

  test("secretKeys를 넘긴다", (t) => {
    const out = t.mock.method(console, "log", () => {});
    createServerLogger({ env: { LOG_FORMAT: "json" }, secretKeys: /employee/i }).info("x", { employee: "LEAK" });
    assert.doesNotMatch(String(callArgs(out)[0]), /LEAK/);
  });

  test("기본 log는 process.env를 읽는다", (t) => {
    const saved = process.env.LOG_FORMAT;
    t.after(() => {
      if (saved === undefined) delete process.env.LOG_FORMAT;
      else process.env.LOG_FORMAT = saved;
    });
    process.env.LOG_FORMAT = "json";
    const err = t.mock.method(console, "error", () => {});
    log.error("기본", { token: "LEAK" });
    const entry = JSON.parse(String(callArgs(err)[0]));
    assert.equal(entry.severity, "ERROR");
    assert.equal(entry.token, "<REDACTED>");
  });
});

describe("setProjectId", () => {
  test("비어 있을 때만 넣는다", () => {
    const env: Env = {};
    setProjectId(undefined, env);
    assert.equal(env.GOOGLE_CLOUD_PROJECT, undefined);
    setProjectId("p1", env);
    assert.equal(env.GOOGLE_CLOUD_PROJECT, "p1");
    setProjectId("p2", env);
    assert.equal(env.GOOGLE_CLOUD_PROJECT, "p1");
  });
});

describe("리뷰 반영 (ax-kit PR #101)", () => {
  const redacted = (fields: Record<string, unknown>) => {
    const { logger, entries } = jsonLogger();
    logger.info("x", fields);
    return entries()[0];
  };

  test("S-1 메일 칸: userMail · user_mail · E_MAIL · mailAddress · MAIL · e-mail · useremail을 가린다", () => {
    const keys = ["userMail", "user_mail", "E_MAIL", "mailAddress", "MAIL", "e-mail", "useremail", "ownerEmail", "emailAddress"];
    const entry = redacted(Object.fromEntries(keys.map((key) => [key, "LEAK"])));
    for (const key of keys) assert.equal(entry[key], "<REDACTED>", key);
  });

  test("S-1 메일이 낱말로 없으면 싣는다 (mailbox · gmailLabel · hotel)", () => {
    const entry = redacted({ mailbox: "inbox", gmailLabel: "l", hotel: "h" });
    assert.equal(entry.mailbox, "inbox");
    assert.equal(entry.gmailLabel, "l");
    assert.equal(entry.hotel, "h");
  });

  test("S-2 서명 키 · JWT · bearer · auth · pwd · 전화 · 주민번호 칸을 가린다", () => {
    const keys = [
      "privateKey",
      "private_key",
      "signingKey",
      "encryptionKey",
      "jwt",
      "x-goog-iap-jwt-assertion",
      "bearer",
      "auth",
      "x-auth",
      "X_AUTH",
      "pwd",
      "phone",
      "phoneNumber",
      "mobile",
      "tel",
      "rrn",
      "ssn",
      "userSsn",
    ];
    const entry = redacted(Object.fromEntries(keys.map((key) => [key, "LEAK"])));
    for (const key of keys) assert.equal(entry[key], "<REDACTED>", key);
  });

  test("S-2 낱말로만 거는 이름은 다른 낱말 안에서는 싣는다 (authorId · oauthState · hotel · title · lesson)", () => {
    const entry = redacted({ authorId: 1, oauthState: "s", title: "t", lesson: "l", hotel: "h" });
    assert.deepEqual(
      { authorId: entry.authorId, oauthState: entry.oauthState, title: entry.title, lesson: entry.lesson, hotel: entry.hotel },
      { authorId: 1, oauthState: "s", title: "t", lesson: "l", hotel: "h" },
    );
  });

  test("S-3 기본값은 LLM 사용량 칸(inputTokens 등)도 가리고, README의 예시 규칙은 사용량 칸만 싣는다", () => {
    const usage = { inputTokens: 10, promptTokens: 3, maxTokens: 100, tokenCount: 5 };
    const secrets = { accessToken: "LEAK", token: "LEAK", id_token: "LEAK", csrfToken: "LEAK", "x-api-token": "LEAK" };
    const strict = redacted({ ...usage });
    for (const key of Object.keys(usage)) assert.equal(strict[key], "<REDACTED>", `기본값: ${key}`);

    // server-logger/README.md 「덜 가리기」 예시와 같은 식
    const llmSafe = new RegExp(DEFAULT_SECRET_KEY.source.replace("token", "(^|_)token(?!_count)(_|$)"), "i");
    assert.notEqual(llmSafe.source, DEFAULT_SECRET_KEY.source, "DEFAULT_SECRET_KEY에 token이 없어 README 예시가 바뀌지 않는다");
    const { logger, out, entries } = jsonLogger(undefined, { secretKeys: llmSafe });
    logger.info("x", { ...usage, ...secrets });
    for (const [key, value] of Object.entries(usage)) assert.equal(entries()[0][key], value, key);
    assert.doesNotMatch(out[0], /LEAK/);
  });

  test("S-4 URL 값은 쿼리 · # 뒤를 빼고 싣는다 (JSON · pretty)", (t) => {
    const entry = redacted({ callback: new URL("https://example.com/cb?token=LEAK#frag"), list: [new URL("https://a.example/x?q=LEAK")] });
    assert.equal(entry.callback, "https://example.com/cb");
    assert.deepEqual(entry.list, ["https://a.example/x"]);

    const info = t.mock.method(console, "info", () => {});
    createLogger({ format: "pretty" }).info("x", { callback: new URL("https://example.com/cb?token=LEAK") });
    assert.deepEqual(callArgs(info), ["x", { callback: "https://example.com/cb" }]);
  });

  test("S-4 직접 만든 toJSON의 결과도 가리고, toJSON이 throw하면 <UNSERIALIZABLE>", () => {
    const dto = { toJSON: () => ({ id: 1, token: "LEAK", nested: { password: "LEAK" } }) };
    const broken = {
      toJSON: () => {
        throw new Error("x");
      },
    };
    const { logger, out, entries } = jsonLogger();
    logger.info("x", { dto, broken, path: "/a" });
    assert.doesNotMatch(out[0], /LEAK/);
    assert.deepEqual(entries()[0].dto, { id: 1, token: "<REDACTED>", nested: { password: "<REDACTED>" } });
    assert.equal(entries()[0].broken, "<UNSERIALIZABLE>");
    assert.equal(entries()[0].path, "/a");
  });

  test("S-4 머리 쌍 배열([이름, 값])은 이름이 비밀이면 값을 가린다", () => {
    const { logger, out, entries } = jsonLogger();
    logger.info("x", {
      headers: [
        ["authorization", "Bearer LEAK"],
        ["Cookie", "SESSION=LEAK"],
        ["accept", "text/html"],
      ],
    });
    assert.doesNotMatch(out[0], /LEAK/);
    assert.deepEqual(entries()[0].headers, [
      ["authorization", "<REDACTED>"],
      ["Cookie", "<REDACTED>"],
      ["accept", "text/html"],
    ]);
  });

  test("S-5 BigInt는 문자로 싣고 다른 칸(path · trace · error)을 버리지 않는다", () => {
    const { logger, entries } = jsonLogger("p");
    const error = new Error("o", { cause: { n: BigInt(7) } });
    logger.error("큰 수", { n: BigInt(1), path: "/a", error, trace: { traceId: "105445aa7843bc8bf206b12000100000" } });
    const entry = entries()[0];
    assert.equal(entry.n, "1");
    assert.equal(entry.path, "/a");
    assert.equal(entry["logging.googleapis.com/trace"], "projects/p/traces/105445aa7843bc8bf206b12000100000");
    assert.deepEqual(entry.error, { name: "Error", message: "o", cause: { n: "7" } });
  });

  test("칸을 읽다가 throw하는 값(getter)이 있어도 로거는 throw하지 않고 오류 · 메시지는 남긴다", (t) => {
    const hostile = Object.defineProperty({}, "boom", {
      enumerable: true,
      get() {
        throw new Error("getter");
      },
    });
    const { logger, err, entries } = jsonLogger();
    const error = new Error("진짜 오류");
    assert.doesNotThrow(() => logger.error("실패", { hostile, error }));
    assert.equal(err.length, 1);
    assert.equal(entries()[0].message, "실패");
    assert.equal(entries()[0].error.message, "진짜 오류");
    assert.equal(entries()[0].stack_trace, error.stack);

    const pretty = t.mock.method(console, "error", () => {});
    assert.doesNotThrow(() => createLogger({ format: "pretty" }).error("실패", { hostile }));
    assert.deepEqual(callArgs(pretty), ["실패"]);
  });

  test("S-8 pretty의 Error는 스택 · digest · cause만 남긴 사본이다 (axios식 config.headers가 찍히지 않는다)", (t) => {
    const error = t.mock.method(console, "error", () => {});
    const axiosLike = Object.assign(new Error("Request failed", { cause: new Error("ECONNRESET") }), {
      digest: "9",
      config: { headers: { Authorization: "Bearer LEAK" } },
      response: { data: { email: "LEAK" } },
    });
    createLogger({ format: "pretty" }).error("BE 호출 실패", { error: axiosLike });
    const shown = (callArgs(error)[1] as { error: Error & { digest?: string; config?: unknown } }).error;
    assert.ok(shown instanceof Error);
    assert.notEqual(shown, axiosLike);
    assert.equal(shown.message, "Request failed");
    assert.equal(shown.stack, axiosLike.stack);
    assert.equal(shown.digest, "9");
    assert.equal((shown.cause as Error).message, "ECONNRESET");
    assert.equal(shown.config, undefined);
    const { inspect } = process.getBuiltinModule("node:util");
    assert.doesNotMatch(inspect(shown, { depth: 10 }), /LEAK/);
  });
});
