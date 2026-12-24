# server-logger

AX Next.js(16) 앱의 서버 로그. Cloud Run에서 Cloud Logging이 읽는 한 줄 JSON(`severity` · `message` · `time` · trace · `stack_trace`)을 남기고, 쿠키 · 토큰 · 메일 같은 칸과 요청 머리 · 쿼리를 싣지 않는다. 로컬(`next dev` · `next build` · 시험)에서는 console에 읽기 쉽게 찍는다.

ax-desk-fe(`lib/server/log.ts`)와 ax-app-hub-fe(`src/lib/server/log.ts`)가 따로 가지고 있던 로거와 `instrumentation.ts`를 합쳤다. BE의 ax-spring-commons에 해당하는 FE 쪽 공통 코드다.

| 파일 | 내용 |
| --- | --- |
| `src/log.ts` | 로거 · 가리기 규칙 · trace 읽기 · `createInstrumentation()`. **받는 저장소는 이 파일 하나만 복사한다** (import 없음) |
| `tests/` | `node --test` 시험(두 레포 시험을 합친 것 + 공통 패키지 시험), `next-types.ts`(Next.js 16 타입 확인) |

## 받는 법 — 파일 복사(vendoring)

디자인 시스템과 같은 방식이다. 릴리즈 태그 `server-logger-vX.Y.Z`의 `server-logger/src/log.ts`를 받는 저장소가 자기 워크플로로 가져와 develop 대상 PR로 만든다. 저장소가 공개라 토큰이 필요 없다.

```sh
tag=$(gh release list --repo daewoong-axtf/ax-kit --limit 100 --json tagName -q '.[].tagName' | grep -m1 '^server-logger-v')
curl -fsSL "https://raw.githubusercontent.com/daewoong-axtf/ax-kit/$tag/server-logger/src/log.ts" -o lib/server/ax-server-logger.ts
```

- 지금 들어 있는 버전은 파일의 `export const VERSION = "X.Y.Z"` 줄로 읽는다. release-please가 릴리즈 때 이 줄을 바꾼다.
- 받은 파일은 고치지 않는다. 앱마다 다른 것은 옆 파일(`lib/server/log.ts`)에서 옵션으로 준다. 고칠 것이 있으면 이 저장소에 PR을 올린다.
- npm · GitHub Packages에 올리지 않는다. GitHub Packages는 조직 밖 PAT로 받으면 404가 나고, git 의존성 · tarball로 `node_modules`에 넣으면 Node가 `node_modules` 안의 `.ts`를 타입 지우기로 돌리지 않아(`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`) `node --test`로 시험하는 레포가 쓸 수 없다. 빌드한 JS를 내면 소스와 빌드 결과를 함께 관리해야 한다.

## 쓰는 법

```ts
// lib/server/log.ts — 앱 설정. 받은 파일을 다시 내보내고 필요하면 옵션을 준다
export * from "./ax-server-logger";
```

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

- `register`: Node 런타임(`NEXT_RUNTIME=nodejs`)에서만 돈다. Cloud Run(`K_SERVICE`)이면 메타데이터 서버에서 프로젝트 ID를 1초 안에 읽어 `GOOGLE_CLOUD_PROJECT`에 넣고 INFO `서버 시작` 한 줄(`revision` · `traceProject`)을 남긴다.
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

가리는 칸을 더하려면 기본에 잇는다.

```ts
// lib/server/log.ts
import { createInstrumentation, createServerLogger, DEFAULT_SECRET_KEY } from "./ax-server-logger";
export * from "./ax-server-logger";
export const log = createServerLogger({ secretKeys: new RegExp(`${DEFAULT_SECRET_KEY.source}|employee[-_]?no`, "i") });
export const instrumentation = createInstrumentation({ logger: log });
```

## 가리는 규칙

- 칸 이름이 `DEFAULT_SECRET_KEY`(`authorization` · `cookie` · `token` · `secret` · `password` · `passwd` · `api[-_]?key` · `access[-_]?key` · `credential` · `session` · `e-?mail`, 대소문자 무시, 이름 일부만 맞아도)에 걸리면 값을 `<REDACTED>`로 바꾼다. 객체 · 배열 · 클래스 인스턴스 · 오류의 `cause` 안까지 들어가고, 다섯 단계보다 깊으면 `<TRUNCATED>`로 자른다.
- `severity` · `message` · `time` · `stack_trace` · `httpRequest` · `logging.googleapis.com/*`는 로거가 채운다. fields로 넘겨도 덮지 못한다.
- `Map` · `URLSearchParams`는 `{}`로 남아 값이 새지 않는다. `Date` · `URL`은 `toJSON`대로 싣는다.
- **가리기는 칸 이름으로만 한다.** `message` · `error.message` · `stack_trace`는 그대로 싣는다. 이름 · 메일 · 사번 같은 값을 메시지에 넣지 않는다. 서버에서 BE를 부르면 오류 메시지에 응답 본문을 넣지 않는다.
- 막지 못하는 곳: Cloud Run 자동 요청 로그(`httpRequest.requestUrl`)는 쿼리까지 적는다. 이 로거로는 막을 수 없다.

## 고치고 릴리즈하기

1. `src/log.ts`와 `tests/`를 고친다. 루트에서 `pnpm test`(타입 확인 `pnpm -C server-logger typecheck` 포함)가 통과해야 한다.
2. 커밋은 `feat(server-logger): …` · `fix(server-logger): …`. 받는 저장소가 고쳐야 하는 변경(내보내는 이름 · 옵션 · 로그 칸 이름이 바뀜)은 `feat(server-logger)!:`.
3. main에 머지하면 release-please가 `server-logger` 릴리즈 PR을 따로 만든다. 머지하면 `server-logger-vX.Y.Z` 태그 · CHANGELOG · GitHub Release가 생기고 `package.json`과 `src/log.ts`의 `VERSION`이 오른다.
4. 받는 저장소는 동기화 워크플로(하루 한 번 · 수동 실행)로 새 태그의 파일을 가져와 PR을 만든다.
