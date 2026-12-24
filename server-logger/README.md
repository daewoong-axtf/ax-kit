# server-logger

AX Next.js(16) 앱의 서버 로그. Cloud Run에서 Cloud Logging이 읽는 한 줄 JSON(`severity` · `message` · `time` · trace · `stack_trace`)을 남긴다. 쿠키 · 토큰 · 메일 같은 이름의 칸은 값을 가리고, `onRequestError`의 요청 머리와 경로 · URL 값의 쿼리는 싣지 않는다(한계는 아래 「가리는 규칙」). 로컬(`next dev` · `next build` · 시험)에서는 console에 읽기 쉽게 찍는다.

ax-desk-fe(`lib/server/log.ts`)와 ax-app-hub-fe(`src/lib/server/log.ts`)가 따로 가지고 있던 로거와 `instrumentation.ts`를 합쳤다. BE의 ax-spring-commons에 해당하는 FE 쪽 공통 코드다.

| 파일 | 내용 |
| --- | --- |
| `src/log.ts` | 로거 · 가리기 규칙 · trace 읽기 · `createInstrumentation()`. **받는 저장소는 이 파일 하나만 복사한다** (import 없음) |
| `tests/` | `node --test` 시험(두 레포 시험을 합친 것 + 공통 패키지 시험), `next-types.ts`(Next.js 16 타입 확인), `standalone.test.ts`(실제 `next build` → `node server.js`) |
| `fixtures/standalone/` | standalone 시험이 빌드하는 받는 저장소 모양의 앱 |

## 받는 법 — 파일 복사(vendoring)

디자인 시스템과 같은 방식이다. 릴리즈 태그 `server-logger-vX.Y.Z`의 `server-logger/src/log.ts`를 받는 저장소가 자기 워크플로로 가져와 develop 대상 PR로 만든다. 저장소가 공개라 ax-kit을 읽는 데는 토큰이 필요 없다(`git ls-remote` · `curl`. `gh release list`는 공개 저장소라도 `gh` 로그인이 필요하다).

```sh
# 가장 새 server-logger 태그 (인증 없이)
tag=$(git ls-remote --tags --refs https://github.com/daewoong-axtf/ax-kit 'refs/tags/server-logger-v*' \
  | sed 's#.*refs/tags/##' | sort -V | tail -1)
curl -fsSL "https://raw.githubusercontent.com/daewoong-axtf/ax-kit/$tag/server-logger/src/log.ts" -o lib/server/ax-server-logger.ts
```

- 지금 들어 있는 버전은 파일의 `export const VERSION = "X.Y.Z"` 줄로 읽는다. release-please가 릴리즈 때 이 줄을 바꾼다.
- 받는 저장소 CI에서 사본이 그 태그의 파일과 같은지 본다. `VERSION`만 비교하면 사본을 고쳐도 알 수 없다.

```sh
f=lib/server/ax-server-logger.ts
v=$(sed -nE 's/^export const VERSION = "([0-9.]+)";.*/\1/p' "$f")
curl -fsSL "https://raw.githubusercontent.com/daewoong-axtf/ax-kit/server-logger-v$v/server-logger/src/log.ts" | cmp - "$f" \
  || { echo "::error::$f가 server-logger-v$v와 다르다. 고칠 것은 ax-kit에 올린다"; exit 1; }
```

- 받은 파일은 고치지 않는다. 앱마다 다른 것은 옆 파일(`lib/server/log.ts`)에서 옵션으로 준다. 고칠 것이 있으면 이 저장소에 PR을 올린다.
- npm · GitHub Packages에 올리지 않는다. GitHub Packages는 조직 밖 PAT로 받으면 404가 나고, git 의존성 · tarball로 `node_modules`에 넣으면 Node가 `node_modules` 안의 `.ts`를 타입 지우기로 돌리지 않아(`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`) `node --test`로 시험하는 레포가 쓸 수 없다. 빌드한 JS를 내면 소스와 빌드 결과를 함께 관리해야 한다.

## 쓰는 법

```ts
// lib/server/log.ts — 앱 설정. 받은 파일을 다시 내보내고 필요하면 옵션을 준다
export * from "./ax-server-logger";
```

`node --test`로 `.ts`를 바로 돌리는 레포(ax-app-hub-fe)는 Node가 확장자 없는 상대 import를 풀지 못한다. `export * from "./ax-server-logger.ts";`로 쓰고 tsconfig에 `"allowImportingTsExtensions": true`를 켠다(`noEmit`이 이미 켜져 있어야 한다. Next.js 16은 이 import를 그대로 빌드한다).

```ts
// instrumentation.ts (src/ 레포는 src/instrumentation.ts)
import type { Instrumentation } from "next";
import { createInstrumentation } from "@/lib/server/log";

const instrumentation = createInstrumentation();
export const register = instrumentation.register;
export const onRequestError: Instrumentation.onRequestError = instrumentation.onRequestError;
```

```ts
// 서버 코드(Route Handler · 서버 컴포넌트 · "use cache")
import { log } from "@/lib/server/log";
log.warn(`[guide] ${slug} 원격 조회 실패: ${(error as Error).message}`, { guide: slug });
log.error("BE 호출 실패", { error, status: res.status });
```

- `register`: Node 런타임에서만 돈다. Next.js가 빌드 때 바꿔 넣는 `process.env.NEXT_RUNTIME`을 글자 그대로 읽는다. standalone(`node server.js`)은 실행 중에 이 값을 채우지 않아서, 변수를 거쳐 읽으면 운영에서 register가 바로 끝난다(`tests/standalone.test.ts`가 막는다). Cloud Run(`K_SERVICE`)이면 메타데이터 서버에서 프로젝트 ID를 1초 안에 읽어 `GOOGLE_CLOUD_PROJECT`에 넣고 INFO `서버 시작` 한 줄(`revision` · `traceProject`)을 남긴다.
- `onRequestError`: 서버 렌더 · Route Handler · Server Action · Proxy 오류를 ERROR 한 줄로 남긴다. 경로는 쿼리 · `#` 뒤를 빼고, 요청 머리는 싣지 않고 trace(`X-Cloud-Trace-Context`, 없으면 `traceparent`)만 읽는다.
- 형식: `LOG_FORMAT`(`json` · `pretty`)이 있으면 따르고, 없으면 `K_SERVICE`가 있을 때만 JSON. DEBUG · INFO는 stdout, WARNING 이상은 stderr.
- 브라우저 코드에서는 쓰지 않는다(console을 그대로 쓴다). `process.env`를 읽는다.

## 옵션 — 앱마다 다른 것

| 옵션 | 기본 | 쓰는 곳 |
| --- | --- | --- |
| `secretKeys` | `DEFAULT_SECRET_KEY` | `createServerLogger({ secretKeys })` · `createLogger({ secretKeys })`. 값을 가릴 칸 이름 정규식. 주면 기본을 바꾼다 |
| `env` | `process.env` | `createServerLogger` · `createInstrumentation`. 형식 · 프로젝트 ID를 읽는 곳 |
| `logger` | `log` | `createInstrumentation({ logger })`. 가리는 칸을 바꾼 로거를 instrumentation에도 쓴다 |
| `fetch` | 전역 `fetch` | `createInstrumentation({ fetch })`. 메타데이터 서버 호출(시험용) |
| `format` · `projectId` · `sink` · `now` | — | `createLogger`. 시험이나 다른 출력이 필요할 때 |

가리는 칸을 더하려면 기본에 잇는다. 덜 가리려면 기본의 일부를 바꾼다(아래 「덜 가리기」).

```ts
// lib/server/log.ts
import { createInstrumentation, createServerLogger, DEFAULT_SECRET_KEY } from "./ax-server-logger";
export * from "./ax-server-logger";
export const log = createServerLogger({ secretKeys: new RegExp(`${DEFAULT_SECRET_KEY.source}|employee[-_]?no`, "i") });
export const instrumentation = createInstrumentation({ logger: log });
```

## 가리는 규칙

- 칸 이름이 `DEFAULT_SECRET_KEY`에 걸리면 값을 `<REDACTED>`로 바꾼다. 대소문자는 무시한다. 칸 이름 그대로 한 번, 낱말로 나눈 모양(`userMail` → `user_mail`, `x-auth` → `x_auth`)으로 한 번 맞춰 본다.
  - 이름 일부만 맞아도 가리는 것: `authorization` · `cookie` · `token` · `secret` · `password` · `passwd` · `pwd` · `api[-_]?key` · `access[-_]?key` · `(private|signing|encryption)[-_]?key` · `credential` · `session` · `jwt` · `bearer` · `e[-_]?mail` · `phone` · `mobile`
  - 낱말 하나로 있을 때만 가리는 것: `mail` · `auth` · `tel` · `rrn` · `ssn` (`userMail` · `x-auth`는 가리고 `mailbox` · `authorId` · `hotel`은 싣는다)
  - 덜 가리는 쪽보다 더 가리는 쪽으로 틀린다. `inputTokens` · `emailVerified` · `isMobile` · `remail`도 가린다.
- 객체 · 배열 · 클래스 인스턴스 · 오류의 `cause` · `toJSON()`의 결과 안까지 들어가고, 다섯 단계보다 깊으면 `<TRUNCATED>`로 자른다. `toJSON`이 throw하면 `<UNSERIALIZABLE>`.
- `[이름, 값]` 두 칸 배열(머리 쌍)은 이름이 비밀이면 값을 가린다.
- `URL` 값은 쿼리 · `#` 뒤를 뺀 주소 문자열로 싣는다. `Date`는 그대로. `Map` · `URLSearchParams` · `Headers`는 `{}`로 남아 값이 새지 않는다. BigInt는 문자로 싣는다.
- JSON의 오류는 `name` · `message` · `digest` · `cause`만 싣는다. pretty(로컬 · `next build`)의 오류도 스택 · `digest` · `cause`만 남긴 사본을 찍는다. axios 오류의 `config.headers` 같은 다른 칸은 어느 쪽에도 나오지 않는다.
- 칸을 읽다가 throw하는 값(getter)이 있어도 로거는 throw하지 않는다. 그 칸들을 버리고 메시지 · 오류는 남긴다.
- `severity` · `message` · `time` · `stack_trace` · `httpRequest` · `logging.googleapis.com/*`는 로거가 채운다. fields로 넘겨도 덮지 못한다.
- **가리기는 칸 이름과 URL 값으로만 한다.** 막지 못하는 곳은 아래와 같다.
  - `message` · `error.message` · `stack_trace`와 문자열 값은 그대로 싣는다. 이름 · 메일 · 사번 같은 값을 메시지에 넣지 않는다. 서버에서 BE를 부르면 오류 메시지에 응답 본문을 넣지 않는다.
  - 주소를 문자열로 넘기면(`{ url: "https://…?token=…" }`) 쿼리까지 싣는다. URL은 `new URL(...)` 그대로 넘기거나 쿼리를 빼고 넘긴다. URL 경로(`/users/<메일>`)에 든 값도 그대로다.
  - 비밀이 아닌 이름의 칸에 비밀 값을 넣으면(`{ value: token }`) 싣는다.
  - Cloud Run 자동 요청 로그(`httpRequest.requestUrl`)는 쿼리까지 적는다. 이 로거로는 막을 수 없다.

### 덜 가리기

LLM 사용량(`inputTokens` · `maxTokens` · `tokenCount`)을 남겨야 하면 `token`을 낱말 하나일 때만 가리게 바꾼다. `accessToken` · `id_token` · `csrfToken`은 그대로 가린다(`tests/log.test.ts`가 이 식을 확인한다).

```ts
export const log = createServerLogger({
  secretKeys: new RegExp(DEFAULT_SECRET_KEY.source.replace("token", "(^|_)token(?!_count)(_|$)"), "i"),
});
```

## 고치고 릴리즈하기

1. `src/log.ts`와 `tests/`를 고친다. 루트에서 `pnpm test`(타입 확인 `pnpm -C server-logger typecheck`, standalone 빌드 시험 포함)가 통과해야 한다. `process.env.NEXT_RUNTIME`처럼 Next.js가 빌드 때 바꿔 넣는 식은 변수를 거쳐 읽지 않는다.
2. 커밋은 `feat(server-logger): …` · `fix(server-logger): …`. 받는 저장소가 고쳐야 하는 변경(내보내는 이름 · 옵션 · 로그 칸 이름이 바뀜)은 `feat(server-logger)!:`.
3. main에 머지하면 release-please가 `server-logger` 릴리즈 PR을 따로 만든다(첫 릴리즈는 `initial-version` 1.0.0). 머지하면 `server-logger-vX.Y.Z` 태그 · CHANGELOG · GitHub Release가 생기고 `package.json`과 `src/log.ts`의 `VERSION`이 오른다.
4. 받는 저장소는 동기화 워크플로(하루 한 번 · 수동 실행)로 새 태그의 파일을 가져와 PR을 만든다.
