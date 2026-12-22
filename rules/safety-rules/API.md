# 최소 안전 규칙 받기 API

AI로 만든 웹앱 최소 안전 규칙 원문을 다른 서비스에서 받아 쓰는 방법이다. AI에게 붙여 넣는 설치 지시문(2번), 한 파일로 된 통합본(2-1번), 그것을 이루는 조각(3번)을 받을 수 있다. 통합본과 조각은 같은 내용이고 셋의 버전은 같다. 원문은 릴리즈 때 GitHub Pages에 정적 파일로 올라간다(`scripts/build-site.ts`). 받는 쪽은 다시 배포하지 않아도 최신 버전을 보인다.

| 항목 | 값 |
| --- | --- |
| Base URL | `https://daewoong-axtf.github.io/ax-kit` |
| 메서드 | `GET`만 |
| 인증 | 없음 |
| CORS | `Access-Control-Allow-Origin: *` (다른 도메인의 브라우저에서도 부를 수 있다) |
| 캐시 | `Cache-Control: max-age=600`. 릴리즈 뒤 Pages 게시에 1~2분, 캐시로 최대 10분이 더 걸린다 |

## 1. 버전 목록 조회

### Request

```http
GET /ax-kit/guides/index.json HTTP/1.1
Host: daewoong-axtf.github.io
```

### Response `200 OK`

`Content-Type: application/json; charset=utf-8`

```json
{
  "guides": {
    "safety-rules": {
      "fileName": "daewoong-safety-rules.md",
      "latest": "3.1.0",
      "versions": [
        {
          "version": "3.1.0",
          "updatedAt": "2026-12-14",
          "path": "guides/safety-rules/3.1.0.md",
          "guidePath": "guides/safety-rules/3.1.0/daewoong-coding-guide.md",
          "files": [
            { "name": "AX-CHECK.md", "path": "guides/safety-rules/3.1.0/AX-CHECK.md" },
            "...(조각 아홉 개, 이름순)"
          ]
        },
        {
          "version": "1.2.0",
          "updatedAt": "2026-11-30",
          "path": "guides/safety-rules/1.2.0.md",
          "guidePath": "guides/safety-rules/1.2.0.md",
          "files": [
            { "name": "COMMIT.md", "path": "guides/safety-rules/1.2.0/COMMIT.md" },
            { "name": "SECURITY.md", "path": "guides/safety-rules/1.2.0/SECURITY.md" },
            { "name": "STACK-JV.md", "path": "guides/safety-rules/1.2.0/STACK-JV.md" },
            { "name": "STACK-PY.md", "path": "guides/safety-rules/1.2.0/STACK-PY.md" },
            { "name": "STACK-TS.md", "path": "guides/safety-rules/1.2.0/STACK-TS.md" },
            { "name": "WORKFLOW.md", "path": "guides/safety-rules/1.2.0/WORKFLOW.md" }
          ]
        },
        { "version": "1.1.0", "updatedAt": "2026-11-19", "path": "guides/safety-rules/1.1.0.md", "guidePath": "guides/safety-rules/1.1.0.md" }
      ]
    },
    "design-system": { "...": "디자인 시스템은 design-system/API.md" }
  }
}
```

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `guides["safety-rules"].fileName` | string | 받기(다운로드) 때 쓸 파일 이름. 최신 버전이 설치 지시문이면 `daewoong-safety-rules.md`, 그 전에는 `daewoong-coding-guide.md` |
| `guides["safety-rules"].latest` | string | 최신 버전. `x.y.z` |
| `versions[]` | array | 모든 버전. 새 버전이 앞에 온다 |
| `versions[].version` | string | 버전. `x.y.z` (태그 `safety-rules-vX.Y.Z`에서 읽는다) |
| `versions[].updatedAt` | string | 기준일. `YYYY-MM-DD` (태그 날짜, 한국 시간) |
| `versions[].path` | string | AX Desk에 보이는 원문 경로. 3.1.0부터 설치 지시문, 그 전 버전은 통합본. Base URL 뒤에 붙여 2번으로 받는다 |
| `versions[].guidePath` | string | 통합본 경로. 3.1.0부터 `guides/safety-rules/<버전>/daewoong-coding-guide.md`, 그 전 버전은 `path`와 같다. 2-1번으로 받는다 |
| `versions[].files` | array · 없을 수 있음 | 그 버전의 조각. 조각으로 나누기 전의 버전(1.1.0까지)에는 이 필드가 없다. 이름순이다 |
| `versions[].files[].name` | string | 조각 파일 이름. 받아서 저장할 때 이 이름을 쓴다 |
| `versions[].files[].path` | string | 조각 경로. Base URL 뒤에 붙여 3번으로 받는다 |

## 2. 원문 조회

### Request

```http
GET /ax-kit/guides/safety-rules/{version}.md HTTP/1.1
Host: daewoong-axtf.github.io
```

| 경로 변수 | 설명 |
| --- | --- |
| `version` | 1번의 `latest`. 버전을 고정하려면 `versions[].version` 중 하나. `latest`라고 적으면 최신 버전이 온다(`latest.md`) |

### Response `200 OK`

`Content-Type: text/markdown; charset=utf-8`

3.1.0부터는 사용자가 AI에게 붙여 넣는 설치 지시문이다(원본 `rules/safety-rules/setup-prompt.md`). 저장소 주소와 ref는 그 버전의 태그로 채워져 있다. AI가 저장소를 그 태그로 받아 조각을 앱 맨 위 폴더에 복사하고 진입 파일이 늘 읽을 세 조각을 가리키게 한다.

```markdown
이 앱에 「AI로 만든 웹앱 최소 안전 규칙」을 넣어줘. ...

저장소: https://github.com/daewoong-axtf/ax-kit
가져올 위치(ref): safety-rules-v3.1.0
...(지시문 전체)
```

3.0.3까지는 통합본이다(2-1번과 같은 글).

한 번 올린 버전(`<버전>.md`)은 바뀌지 않는다. `latest.md`만 릴리즈 때 바뀐다.

## 2-1. 통합본 조회

조각을 한 파일로 합친 원문이다. 저장소를 받을 수 없을 때의 대체 수단이다.

```http
GET /ax-kit/{guidePath} HTTP/1.1
Host: daewoong-axtf.github.io
```

`guidePath`는 1번의 `versions[].guidePath`다. 최신 버전은 `guides/safety-rules/latest/daewoong-coding-guide.md`로도 받는다(3.1.0부터).

```markdown
# AI로 만든 웹앱 최소 안전 규칙 (v3.1.0)

- 제공: AXTF
- 기준일: 2026-12-14
...(원문 전체)
```

첫 줄의 `(vX.Y.Z)`는 경로의 `{version}`과 같다. 3.0.1부터 릴리즈 PR이 첫 줄을 새 버전으로 함께 올리므로(3.0.1 게시본은 첫 줄이 `v3.0.0`으로 남아 있다), 첫 줄로 받은 버전을 판별해야 하면 3.0.2 이상에서 믿는다.

## 3. 조각 조회

통합본을 이루는 조각을 파일 하나씩 받는다. 앱 저장소에 규칙을 여러 파일로 나눠 넣는 서비스가 쓴다.

### Request

```http
GET /ax-kit/guides/safety-rules/{version}/{name} HTTP/1.1
Host: daewoong-axtf.github.io
```

| 경로 변수 | 설명 |
| --- | --- |
| `version` | 1번의 `versions[].version`. `latest`라고 적으면 최신 버전이 온다 |
| `name` | 1번의 `versions[].files[].name` |

| 조각 | 내용 | 적용 |
| --- | --- | --- |
| `WORKFLOW.md` | 작업 방식 — 상황별 규칙 파일 표, 적용 대상과 기술 스택, 스택 판별, AX 검사 시점, 개발 순서, 규격화 원칙 | 항상 |
| `SECURITY.md` | 공통 규칙 1~17번 | 항상 |
| `COMMIT.md` | 커밋 규칙 | 항상 |
| `STACK-TS.md` | TypeScript + React(Next.js) 규칙 (TS-1~TS-10) | 프론트엔드 코드 |
| `STACK-PY.md` | Python + FastAPI 규칙 (PY-1~PY-10) | Python 백엔드 코드 |
| `STACK-JV.md` | Java·Kotlin + Spring Boot 규칙 (JV-1~JV-10) | Java·Kotlin 백엔드 코드 |
| `AX-CHECK.md` | AX 검사 절차 — 채점 방법, 리포트 양식, 검사 후 안내, 마이그레이션 대화, 리팩토링, 핸드오프 | 검사·점검·규칙 마이그레이션 요청, 새 앱 첫 기능 완성·공유 전, 리포트가 없는 기존 앱 (3.0.0부터) |
| `REFACTOR.md` | 리팩토링 절차 — 규격화와 리팩토링, 테스트가 없는 프로젝트, 코드 악취와 대응 기법 | 리팩토링·구조 변경, 표준 밖 스택 옮기기, 테스트가 없는 앱 (3.0.0부터) |
| `DATABASE.md` | DB 만들기와 연결 — 내 PC의 PostgreSQL, 연결, 테이블 구조 바꾸기, 데이터 넣기 | DB를 쓰는 기능을 만들거나 고칠 때 (3.1.0에는 없고 그 뒤에 더해졌다) |
| `MIGRATE-SQLITE.md` | SQLite를 PostgreSQL로 옮기기 | SQLite를 발견했을 때 (3.0.0부터) |
| `MIGRATE-MYSQL.md` | MySQL·MariaDB를 PostgreSQL로 옮기기 | MySQL·MariaDB를 발견했을 때 (4.0.0에는 없고 그 뒤에 더해졌다) |
| `MIGRATE-MONGODB.md` | MongoDB를 PostgreSQL로 옮기기 | MongoDB를 발견했을 때 (4.0.0에는 없고 그 뒤에 더해졌다) |

### Response `200 OK`

`Content-Type: text/markdown; charset=utf-8`

```markdown
# 공통 규칙

모든 웹앱에 항상 적용하는 보안·운영 규칙(1~17번)이다.
...(조각 전체)
```

- 조각에는 버전과 기준일이 적혀 있지 않다. 1번의 값을 쓴다.
- 조각은 서로를 규칙 번호(`10번`, `TS-1`)와 절 이름(`"스택 판별"`)으로 가리킨다. 번호만 쓴 참조는 `SECURITY.md`, 스택 판별은 `WORKFLOW.md`에 있다. 일부만 넣으면 가리키는 곳이 없는 참조가 생기므로 **조각은 모두 함께 넣는 것을 권한다.**
- 3.0.0부터 `WORKFLOW.md`의 상황별 절을 `AX-CHECK.md`·`REFACTOR.md`·`MIGRATE-SQLITE.md`로 나눴다. 대화마다 늘 읽게 할 것은 `WORKFLOW.md`·`SECURITY.md`·`COMMIT.md`이고, 상황별 조각과 `STACK-*.md`는 같은 폴더에 두기만 하면 된다. 에이전트는 `WORKFLOW.md`의 "상황별 규칙 파일" 표와 각 규칙 자리의 "`○○.md`를 연다" 줄을 보고 파일 이름으로 열어 읽는다. 그래서 조각 파일 이름을 바꾸지 말고 받은 이름 그대로 둔다.
- **조각의 수와 이름은 버전마다 다르다.** 받는 쪽은 이름을 코드에 고정해 두지 말고 그 버전의 `files[]`에 있는 조각을 모두 받는다. 모르는 이름을 건너뛰면 `WORKFLOW.md`가 가리키는 파일이 앱에 없게 된다.
- 에이전트가 조각을 읽게 하는 지시("작업 전에 이 파일들을 읽는다", `@SECURITY.md` 등)는 받는 쪽이 자기 진입 파일에 적는다. 조각 안에는 그런 지시가 없다.
- AI 도구마다 진입 파일과 가져오기 방식이 다르다. Claude Code `CLAUDE.md`는 `@파일` 가져오기로 내용을 펼치지만, Codex `AGENTS.md`에는 가져오기가 없고 기본 32KiB에서 잘라 읽는다. 조각이나 통합본을 `AGENTS.md`에 그대로 붙이지 말고, 에이전트가 파일을 열어 읽도록 지시한다.

## 오류

| 상태 | 언제 | 받는 쪽 처리 |
| --- | --- | --- |
| `404 Not Found` | 없는 버전, 잘못된 경로 | 저장해 둔 사본을 보인다 |
| 시간 초과 · 네트워크 오류 | Pages 장애 | 저장해 둔 사본을 보인다 |

## 호출 예시

```bash
curl https://daewoong-axtf.github.io/ax-kit/guides/index.json
curl https://daewoong-axtf.github.io/ax-kit/guides/safety-rules/1.1.0.md
curl https://daewoong-axtf.github.io/ax-kit/guides/safety-rules/latest/SECURITY.md
```

```ts
const BASE = "https://daewoong-axtf.github.io/ax-kit";

async function getSafetyRules() {
  const opts = { signal: AbortSignal.timeout(5000) };

  // 1. 버전 목록 조회
  const index = await (await fetch(`${BASE}/guides/index.json`, opts)).json();
  const entry = index.guides["safety-rules"];
  const latest = entry.versions.find((v) => v.version === entry.latest);

  // 2. 원문 조회
  const markdown = await (await fetch(`${BASE}/${latest.path}`, opts)).text();

  return { markdown, version: latest.version, updatedAt: latest.updatedAt, fileName: entry.fileName };
}
```

조각을 모두 받으려면 1번의 `files`를 돌며 받는다.

```ts
async function getSafetyRuleParts() {
  const opts = { signal: AbortSignal.timeout(5000) };
  const index = await (await fetch(`${BASE}/guides/index.json`, opts)).json();
  const entry = index.guides["safety-rules"];
  const latest = entry.versions.find((v) => v.version === entry.latest);

  const files = await Promise.all(
    (latest.files ?? []).map(async ({ name, path }) => ({
      name,
      markdown: await (await fetch(`${BASE}/${path}`, opts)).text(),
    })),
  );

  return { version: latest.version, updatedAt: latest.updatedAt, files };
}
```

## 받아 쓸 때 지킬 것

- **1번을 먼저 받고 그 `path`(통합본은 `guidePath`)로 원문을 받는다.** `latest.md`를 따로 받으면 릴리즈 직후 잠깐 버전과 원문이 어긋날 수 있다.
- **버전 · 기준일은 1번 값을 보인다.** 원문 첫머리의 `(vX.Y.Z)` · `기준일` 글이 아니라 태그 값이 정본이다.
- **서버에서 받아 캐시한다.** 5분이면 충분하다. 화면을 열 때마다 부르지 않는다.
- **받지 못하면 저장해 둔 사본을 보인다.** 실패한 결과는 짧게(1분쯤) 캐시해 곧 다시 받는다.

참고 구현: AX Desk 프론트엔드 `lib/guide/remote.ts`(받기 · 형식 검사)와 `lib/guide/content.ts`(5분 캐시, 실패하면 사본).
