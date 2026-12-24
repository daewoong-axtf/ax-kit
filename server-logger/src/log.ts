/**
 * AX 서버 로그 — Next.js(16) 서버에서 Cloud Logging이 읽는 한 줄 JSON을 남긴다.
 * 원본: https://github.com/daewoong-axtf/ax-kit/tree/main/server-logger (ax-desk-fe · ax-app-hub-fe에서 옮겨 합쳤다)
 * 받는 저장소는 이 파일을 고치지 않는다. 바꿀 것은 ax-kit에 PR로 올리고 새 릴리즈를 받는다.
 * 앱마다 다른 것은 옵션으로 준다(createServerLogger · createLogger의 secretKeys, createInstrumentation의 logger).
 *
 * Cloud Run에서는 한 줄 JSON으로 찍어 Cloud Logging이 severity · trace · 스택을 읽게 하고,
 * 로컬(next dev · next build · 테스트)에서는 console에 읽기 쉽게 찍는다.
 * - 칸 이름: https://cloud.google.com/logging/docs/structured-logging (severity · message · time · logging.googleapis.com/trace)
 * - 스택은 stack_trace에 싣는다. Error Reporting이 이 칸을 읽는다
 *   (https://cloud.google.com/error-reporting/docs/formatting-error-messages)
 * 서버 코드(instrumentation · Route Handler · 서버 컴포넌트 · "use cache")의 Node 런타임에서만 쓴다. 브라우저 코드는 console을 그대로 쓴다.
 *
 * 가리기는 칸 이름(token · cookie · email 등)으로 한다. 칸 안의 URL은 쿼리 · # 뒤를 뺀다.
 * message · error.message · stack_trace와 문자열 값은 그대로 싣는다.
 * 그러니 이름 · 메일 · 사번 같은 값을 메시지에 넣지 않는다. 서버에서 BE를 부르게 되면 오류 메시지에 응답 본문을 넣지 않는다.
 *
 * 한 파일로 둔다(import 없음). 받는 저장소가 이 파일 하나만 복사해 vitest · node --test(타입 지우기) · next build에서 그대로 쓴다.
 * 그래서 enum · 생성자 매개변수 속성처럼 타입만 지워서는 돌지 않는 문법을 쓰지 않는다.
 */

/** 이 파일의 server-logger 릴리즈 버전. 받는 저장소의 동기화 스크립트가 이 줄로 지금 버전을 읽는다 */
export const VERSION = "0.0.0"; // x-release-please-version

export type Severity = "DEBUG" | "INFO" | "WARNING" | "ERROR" | "CRITICAL";
export type LogFormat = "json" | "pretty";

export interface Trace {
  /** 32자리 16진수 */
  traceId: string;
  /** 16자리 16진수 */
  spanId?: string;
  sampled?: boolean;
}

export interface LogFields {
  error?: unknown;
  trace?: Trace;
  [key: string]: unknown;
}

export interface Logger {
  debug(message: string, fields?: LogFields): void;
  info(message: string, fields?: LogFields): void;
  warn(message: string, fields?: LogFields): void;
  error(message: string, fields?: LogFields): void;
  critical(message: string, fields?: LogFields): void;
}

export interface LoggerOptions {
  /** 함수면 찍을 때마다 다시 고른다 */
  format: LogFormat | (() => LogFormat);
  /** trace 칸에 쓰는 GCP 프로젝트 ID. 모르면 trace 칸을 싣지 않는다 */
  projectId?: () => string | undefined;
  /** JSON 한 줄을 쓰는 곳. 기본은 stdout(DEBUG · INFO) · stderr(WARNING 이상) */
  sink?: { out: (line: string) => void; err: (line: string) => void };
  now?: () => Date;
  /**
   * 값을 가리는 칸 이름. 기본은 DEFAULT_SECRET_KEY. 주면 기본을 바꾼다.
   * 더하려면 new RegExp(`${DEFAULT_SECRET_KEY.source}|ssn`, "i")처럼 기본에 잇는다
   */
  secretKeys?: RegExp;
}

export type Env = Partial<Record<string, string | undefined>>;

/**
 * 값을 싣지 않는 칸 이름. 머리 · 쿠키 · 토큰 · 접속 키 · 서명 키 · 비밀값 · 메일 · 전화 · 주민번호
 * (SSOT AUTH-04 · AUTH-05: 토큰은 백엔드가 쥔다). 칸 이름의 일부만 맞아도 가린다(accessToken · ownerEmail).
 * 칸 이름은 그대로 한 번, 낱말로 나눈 모양(userMail → user_mail, x-auth → x_auth)으로 한 번 맞춰 본다.
 * (^|_)…(_|$)는 낱말 하나로 있을 때만 걸린다(mail · auth · tel · rrn · ssn — authorId · mailbox · hotel은 싣는다).
 * 덜 가리는 쪽보다 더 가리는 쪽으로 틀린다: inputTokens · emailVerified · isMobile도 가린다. 덜 가리려면 secretKeys로 바꾼다
 */
export const DEFAULT_SECRET_KEY =
  /authorization|cookie|token|secret|password|passwd|pwd|api[-_]?key|access[-_]?key|(private|signing|encryption)[-_]?key|credential|session|jwt|bearer|(^|_)auth(_|$)|e[-_]?mail|(^|_)mail(_|$)|phone|mobile|(^|_)(tel|rrn|ssn)(_|$)/i;

/** 칸 이름을 소문자 낱말과 _로 (accessToken → access_token, E-MAIL → e_mail, XMLHttpToken → xml_http_token) */
function wordKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .toLowerCase();
}

/** LOG_FORMAT(json · pretty)이 있으면 따르고, 없으면 Cloud Run(K_SERVICE가 있음)에서만 JSON */
export function pickFormat(env: Env): LogFormat {
  if (env.LOG_FORMAT === "json" || env.LOG_FORMAT === "pretty") return env.LOG_FORMAT;
  return env.K_SERVICE ? "json" : "pretty";
}

const PRETTY_METHOD = {
  DEBUG: "debug",
  INFO: "info",
  WARNING: "warn",
  ERROR: "error",
  CRITICAL: "error",
} as const satisfies Record<Severity, keyof Console>;

const REDACTED = "<REDACTED>";
const TRUNCATED = "<TRUNCATED>";
const UNSERIALIZABLE = "<UNSERIALIZABLE>";
const MAX_DEPTH = 5;
// 로거가 채우는 칸. fields로 넘겨도 덮어쓰지 못하게 뺀다
const RESERVED_KEY = /^(severity|message|time|stack_trace|httpRequest|logging\.googleapis\.com\/.*)$/;

export function createLogger(options: LoggerOptions): Logger {
  const { projectId = () => undefined, now = () => new Date(), secretKeys = DEFAULT_SECRET_KEY } = options;
  const format = typeof options.format === "function" ? options.format : () => options.format as LogFormat;
  const sink = options.sink ?? {
    out: (line: string) => console.log(line),
    err: (line: string) => console.error(line),
  };
  // 정규식에 g · y 깃발이 있으면 test()가 lastIndex를 옮겨 같은 칸 이름도 번갈아 놓친다. 깃발을 떼고 쓴다
  const pattern = new RegExp(secretKeys.source, secretKeys.flags.replace(/[gy]/g, ""));
  const secret: SecretTest = (key) => pattern.test(key) || pattern.test(wordKey(key));

  // 로그를 찍다가 throw하면 부른 쪽(오류 처리 코드)까지 깨진다. 칸을 못 읽으면 칸을 버리고 메시지는 남긴다
  const write = (severity: Severity, message: string, fields: LogFields = {}) => {
    if (format() === "pretty") {
      let rest: LogFields;
      try {
        rest = redact(fields, "pretty", secret) as LogFields;
      } catch {
        rest = {};
      }
      const args: unknown[] = [message];
      if (Object.keys(rest).length > 0) args.push(rest);
      console[PRETTY_METHOD[severity]](...args);
      return;
    }
    const line = toJsonLine(severity, message, fields, projectId(), now(), secret);
    if (severity === "DEBUG" || severity === "INFO") sink.out(line);
    else sink.err(line);
  };

  return {
    debug: (message, fields) => write("DEBUG", message, fields),
    info: (message, fields) => write("INFO", message, fields),
    warn: (message, fields) => write("WARNING", message, fields),
    error: (message, fields) => write("ERROR", message, fields),
    critical: (message, fields) => write("CRITICAL", message, fields),
  };
}

export interface ServerLoggerOptions {
  /** 기본은 DEFAULT_SECRET_KEY (LoggerOptions.secretKeys) */
  secretKeys?: RegExp;
  /** 기본은 process.env. 형식(LOG_FORMAT · K_SERVICE) · 프로젝트 ID(GOOGLE_CLOUD_PROJECT)를 찍을 때마다 여기서 읽는다 */
  env?: Env;
}

/** 서버 어디서나 쓰는 로거를 만든다. 형식 · 프로젝트 ID는 찍을 때마다 env에서 읽는다 */
export function createServerLogger(options: ServerLoggerOptions = {}): Logger {
  const env = options.env ?? process.env;
  return createLogger({
    format: () => pickFormat(env),
    projectId: () => env.GOOGLE_CLOUD_PROJECT || undefined,
    secretKeys: options.secretKeys,
  });
}

/** 기본 옵션의 서버 로거. 가리는 칸을 바꿀 앱은 createServerLogger로 따로 만든다 */
export const log: Logger = createServerLogger();

type SecretTest = (key: string) => boolean;

// BigInt는 JSON.stringify가 throw한다. 문자로 싣는다
const bigintToString = (_key: string, value: unknown) => (typeof value === "bigint" ? value.toString() : value);

function toJsonLine(
  severity: Severity,
  message: string,
  fields: LogFields,
  projectId: string | undefined,
  now: Date,
  secret: SecretTest,
) {
  const time = now.toISOString();
  try {
    return JSON.stringify(jsonEntry(severity, message, fields, projectId, time, secret), bigintToString);
  } catch {
    // 칸을 읽다가 throw하는 값(getter 등)이 있으면 그 칸들을 버리고 오류만 남긴다 (순환은 redact가 MAX_DEPTH에서 끊는다)
  }
  try {
    const { error } = fields;
    const stack = error instanceof Error ? error.stack : undefined;
    return JSON.stringify(
      { severity, message, time, error: error === undefined ? undefined : describeError(error, secret), stack_trace: stack },
      bigintToString,
    );
  } catch {
    return JSON.stringify({ severity, message, time });
  }
}

function jsonEntry(
  severity: Severity,
  message: string,
  fields: LogFields,
  projectId: string | undefined,
  time: string,
  secret: SecretTest,
) {
  const { error, trace, ...rest } = fields;
  const extra = Object.fromEntries(
    Object.entries(redact(rest, "json", secret) as object).filter(([key]) => !RESERVED_KEY.test(key)),
  );
  const entry: Record<string, unknown> = { ...extra, severity, message, time };
  if (error !== undefined) {
    entry.error = describeError(error, secret);
    if (error instanceof Error && error.stack) entry.stack_trace = error.stack;
  }
  if (trace && projectId) {
    entry["logging.googleapis.com/trace"] = `projects/${projectId}/traces/${trace.traceId}`;
    if (trace.spanId) entry["logging.googleapis.com/spanId"] = trace.spanId;
    if (trace.sampled !== undefined) entry["logging.googleapis.com/trace_sampled"] = trace.sampled;
  }
  return entry;
}

interface ErrorInfo {
  name?: string;
  message: string;
  digest?: string;
  /** Error가 아닌 cause는 가린 값 그대로 */
  cause?: ErrorInfo | unknown;
}

/** 오류를 JSON 칸으로. cause는 두 단계까지 따라간다 (BE 호출을 감싼 오류의 원인) */
function describeError(error: unknown, secret: SecretTest, depth = 0): ErrorInfo {
  if (!(error instanceof Error)) return { message: String(error) };
  const info: ErrorInfo = { name: error.name, message: error.message };
  const digest = (error as { digest?: unknown }).digest;
  if (digest !== undefined) info.digest = String(digest);
  if (error.cause !== undefined && depth < 2) {
    info.cause =
      error.cause instanceof Error ? describeError(error.cause, secret, depth + 1) : redact(error.cause, "json", secret);
  }
  return info;
}

/**
 * pretty에서 보이는 Error. 스택 · digest · cause만 남긴 사본이다. 원본을 그대로 console에 넘기면 util.inspect가
 * 오류에 붙은 다른 칸(axios 오류의 config.headers.Authorization 같은 것)까지 찍는다
 */
function prettyError(error: Error, secret: SecretTest, depth = 0): Error {
  const copy = new Error(error.message);
  copy.stack = error.stack;
  const digest = (error as { digest?: unknown }).digest;
  if (digest !== undefined) Object.assign(copy, { digest: String(digest) });
  if (error.cause !== undefined && depth < 2) {
    copy.cause = error.cause instanceof Error ? prettyError(error.cause, secret, depth + 1) : redact(error.cause, "pretty", secret);
  }
  return copy;
}

/**
 * 비밀 칸 이름의 값을 가린다. 객체 · 배열 · 클래스 인스턴스는 자기 칸을 따라 들어간다(JSON.stringify가 인스턴스의 칸을 그대로 쓰므로 가려야 한다).
 * - Date는 그대로(toJSON · inspect). URL은 쿼리 · # 뒤를 뺀 주소 문자열로 싣는다(?token= 같은 값이 새지 않게)
 * - 그 밖의 toJSON이 있는 것은 toJSON()의 결과를 다시 가린다(DTO의 toJSON이 비밀 칸을 내놓을 수 있다)
 * - ["authorization", "Bearer …"]처럼 이름 · 값 두 칸 배열(머리 쌍)은 이름이 비밀이면 값을 가린다
 * - Error는 JSON에서 describeError(그대로 두면 {}가 된다), pretty에서 prettyError로 바꾼다
 * 너무 깊으면 잘라 가리지 못한 값이 새지 않게 한다
 */
function redact(value: unknown, mode: LogFormat, secret: SecretTest, depth = 0): unknown {
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Error) return mode === "json" ? describeError(value, secret) : prettyError(value, secret);
  if (value instanceof Date) return value;
  if (value instanceof URL) return `${value.origin}${value.pathname}`;
  if (depth >= MAX_DEPTH) return TRUNCATED;
  const toJSON = (value as { toJSON?: unknown }).toJSON;
  if (typeof toJSON === "function") {
    let json: unknown;
    try {
      json = toJSON.call(value);
    } catch {
      return UNSERIALIZABLE;
    }
    return redact(json, mode, secret, depth + 1);
  }
  if (Array.isArray(value)) {
    if (value.length === 2 && typeof value[0] === "string" && secret(value[0])) return [value[0], REDACTED];
    return value.map((item) => redact(item, mode, secret, depth + 1));
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, secret(key) ? REDACTED : redact(item, mode, secret, depth + 1)]),
  );
}

type Headers = Record<string, string | string[] | undefined>;

const CLOUD_TRACE = /^([0-9a-f]{32})(?:\/(\d+))?(?:;o=([01]))?$/i;
// spanId는 64비트다. 넘는 값은 아래 64비트만 쓴다. ES2017 대상에서도 빌드되게 bigint 리터럴(0n)을 쓰지 않는다
const U64 = BigInt("0xffffffffffffffff");
const TRACEPARENT = /^[0-9a-f]{2}-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i;

function header(headers: Headers, name: string): string | undefined {
  const value = headers[name];
  return Array.isArray(value) ? value[0] : value;
}

/** Cloud Run이 붙이는 X-Cloud-Trace-Context(없으면 traceparent)에서 trace를 읽는다 */
export function traceFields(headers: Headers): Trace | undefined {
  const cloud = header(headers, "x-cloud-trace-context")?.trim().match(CLOUD_TRACE);
  if (cloud) {
    const [, traceId, span, sampled] = cloud;
    const trace: Trace = { traceId: traceId.toLowerCase() };
    // X-Cloud-Trace-Context의 span은 10진수, Cloud Logging spanId는 16자리 16진수다
    if (span) trace.spanId = (BigInt(span) & U64).toString(16).padStart(16, "0");
    if (sampled) trace.sampled = sampled === "1";
    return trace;
  }
  const parent = header(headers, "traceparent")?.trim().match(TRACEPARENT);
  if (parent) {
    const [, traceId, spanId, flags] = parent;
    return { traceId: traceId.toLowerCase(), spanId: spanId.toLowerCase(), sampled: (parseInt(flags, 16) & 1) === 1 };
  }
  return undefined;
}

/** Next.js onRequestError의 두 번째 인자 (Instrumentation.onRequestError의 errorRequest) */
export interface ErrorRequest {
  path: string;
  method: string;
  headers: Headers;
}

/** Next.js onRequestError의 세 번째 인자 (Instrumentation.onRequestError의 errorContext) */
export interface ErrorContext {
  routerKind?: string;
  routePath?: string;
  routeType?: string;
  renderSource?: string;
  revalidateReason?: string;
  renderType?: string;
}

/**
 * onRequestError가 받은 값 가운데 로그에 싣는 것. 머리(쿠키 · 토큰)는 싣지 않고 trace만 읽는다.
 * 경로의 쿼리와 # 뒤는 뺀다. 검색어 · 돌아갈 주소에 이름 같은 값이 들어갈 수 있다
 */
export function requestErrorFields(error: unknown, request: ErrorRequest, context: ErrorContext): LogFields {
  return {
    error,
    path: request.path.split(/[?#]/)[0],
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
    renderSource: context.renderSource,
    revalidateReason: context.revalidateReason,
    trace: traceFields(request.headers),
  };
}

/**
 * trace 칸에 쓸 프로젝트 ID. instrumentation register()가 메타데이터 서버에서 읽어 넣는다.
 * 모듈 변수가 아니라 process.env에 둔다. 빌드하면 이 파일이 instrumentation 청크와 앱 청크에 따로 들어가
 * 모듈 변수는 한쪽에만 들어간다. 이미 있으면 덮지 않는다
 */
export function setProjectId(id: string | undefined, env: Env = process.env) {
  if (id && !env.GOOGLE_CLOUD_PROJECT) env.GOOGLE_CLOUD_PROJECT = id;
}

const METADATA_PROJECT_ID = "http://metadata.google.internal/computeMetadata/v1/project/project-id";

/**
 * Cloud Run에서 GOOGLE_CLOUD_PROJECT가 없으면 메타데이터 서버에서 프로젝트 ID를 읽는다.
 * 1초 안에 못 받으면 trace 칸 없이 간다 (서버 시작을 막지 않는다)
 */
export async function loadProjectId(env: Env = process.env, fetchFn: typeof fetch = fetch): Promise<string | undefined> {
  if (env.GOOGLE_CLOUD_PROJECT) return env.GOOGLE_CLOUD_PROJECT;
  if (!env.K_SERVICE) return undefined;
  try {
    const res = await fetchFn(METADATA_PROJECT_ID, {
      headers: { "Metadata-Flavor": "Google" },
      signal: AbortSignal.timeout(1000),
    });
    if (!res.ok) return undefined;
    return (await res.text()).trim() || undefined;
  } catch {
    return undefined;
  }
}

export interface InstrumentationOptions {
  /** 기본은 log. 가리는 칸을 바꾼 앱은 createServerLogger로 만든 로거를 준다 */
  logger?: Logger;
  /** 기본은 process.env */
  env?: Env;
  /** 메타데이터 서버를 부를 fetch. 기본은 전역 fetch (시험에서 바꾼다) */
  fetch?: typeof fetch;
}

export interface ServerInstrumentation {
  /** instrumentation.ts의 register */
  register(): Promise<void>;
  /** instrumentation.ts의 onRequestError. Next.js Instrumentation.onRequestError 자리에 그대로 넣는다 */
  onRequestError(error: unknown, request: Readonly<ErrorRequest>, context: Readonly<ErrorContext>): void;
}

/**
 * instrumentation.ts의 register · onRequestError를 만든다.
 * register: Node 런타임에서만 프로젝트 ID를 읽어 env에 넣고, Cloud Run이면 INFO `서버 시작` 한 줄을 남긴다
 *   (배포 뒤 JSON 로그 · trace 준비를 확인하는 표시다. Next.js 시작 안내는 severity 없는 텍스트)
 * onRequestError: 서버 렌더 · Route Handler · Server Action · Proxy에서 난 오류를 ERROR로 남긴다
 */
export function createInstrumentation(options: InstrumentationOptions = {}): ServerInstrumentation {
  const logger = options.logger ?? log;
  const env = options.env ?? process.env;
  return {
    async register() {
      // Next.js는 빌드할 때 `process.env.NEXT_RUNTIME`이라는 글자를 찾아 "nodejs" · "edge"로 바꿔 넣는다.
      // standalone(node server.js)은 실행 중에 이 값을 채우지 않으니, env 같은 변수를 거쳐 읽으면 늘 undefined가 되어
      // 운영에서 register가 바로 끝난다(trace 칸 · 서버 시작 줄이 빠진다). 반드시 이 식을 글자 그대로 둔다 — tests/package.test.ts
      const runtime = options.env ? options.env.NEXT_RUNTIME : process.env.NEXT_RUNTIME;
      if (runtime !== "nodejs") return;
      // trace 칸(logging.googleapis.com/trace)에 쓸 프로젝트 ID. Cloud Run에서만 읽는다
      const projectId = await loadProjectId(env, options.fetch);
      setProjectId(projectId, env);
      if (env.K_SERVICE) {
        logger.info("서버 시작", { revision: env.K_REVISION, traceProject: projectId ? "found" : "missing" });
      }
    },
    onRequestError(error, request, context) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error(
        `서버 오류 (${context.routeType} ${context.routePath}): ${message}`,
        requestErrorFields(error, request, context),
      );
    },
  };
}
