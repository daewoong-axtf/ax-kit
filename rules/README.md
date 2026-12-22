# rules/ — AI 코딩 규칙 원문

AI 코딩 도구에 넣어 쓰는 회사 규칙의 원문이다. 폴더 하나가 문서 하나이고, 문서마다 따로 버전을 매긴다.

처음이면 [폴더 구성](#폴더-구성)과 [고치고 배포하기](#고치고-배포하기)만 읽으면 된다.

| 폴더 | 문서 | AX Desk에 보이는 원문 (받는 파일 이름) | 대체 수단 | AX Desk |
| --- | --- | --- | --- | --- |
| `safety-rules/` | AI로 만든 웹앱 최소 안전 규칙 | 설치 지시문 (`daewoong-safety-rules.md`) | 통합본 `daewoong-coding-guide.md` | 코딩 가이드 › 최소 안전 규칙 |

3.1.0부터 AX Desk의 "md" 탭 · 복사 · 받기는 짧은 **설치 지시문**이다. 사용자가 AI에게 붙여 넣으면 AI가 저장소를 그 버전 태그(`safety-rules-vX.Y.Z`)로 받아 `parts/`의 조각을 모두 앱 맨 위 폴더에 복사하고, 진입 파일(`CLAUDE.md` · `AGENTS.md`)이 늘 읽을 `WORKFLOW.md` · `SECURITY.md` · `COMMIT.md`를 가리키게 한다. 앱 맨 위에 `APPHUB.md`가 있으면(AppHub로 만든 앱) 규칙 파일은 AppHub가 관리하고 최신화하므로 아무 파일도 바꾸지 않고 그렇게 알리고 끝낸다. 규칙을 넣은 뒤 앱 코드가 이미 있고 AX 검사 리포트가 없으면 지금 검사할지 한 번 묻고, 사용자가 좋다고 할 때만 `AX-CHECK.md`대로 검사한다. Codex처럼 긴 파일을 끝까지 읽지 못하는 도구가 있어 통합본 대신 이렇게 한다. 지시문의 원본은 `safety-rules/setup-prompt.md`이고, 저장소 주소와 ref(`{{REPOSITORY}}` · `{{REF}}`)는 Pages에 올릴 때 태그로 채운다. 통합본은 저장소를 받을 수 없을 때 쓰는 대체 수단으로 계속 만들고 게시한다.

## 다른 서비스에서 받아 쓰기

규칙 원문은 GitHub Pages에 정적 파일로 올라가 있어 인증 없이 `GET` 요청으로 받는다. 다른 도메인의 브라우저에서도 받을 수 있다(`Access-Control-Allow-Origin: *`).

| 무엇 | 주소 | 응답 |
| --- | --- | --- |
| 최신 원문 | `https://daewoong-axtf.github.io/ax-kit/guides/safety-rules/latest.md` | `text/markdown` — 3.1.0부터 설치 지시문 |
| 버전별 원문 | `https://daewoong-axtf.github.io/ax-kit/guides/safety-rules/<버전>.md` | `text/markdown` — 3.1.0부터 설치 지시문, 그 전 버전은 통합본 |
| 통합본 | `https://daewoong-axtf.github.io/ax-kit/<guidePath>` | `text/markdown` — 3.1.0부터 `guides/safety-rules/<버전>/daewoong-coding-guide.md`. `<버전>` 자리에 `latest`도 된다 |
| 조각 | `https://daewoong-axtf.github.io/ax-kit/guides/safety-rules/<버전>/<조각>.md` | `text/markdown` — `SECURITY.md` · `COMMIT.md` 등. `<버전>` 자리에 `latest`도 된다 |
| 버전 · 기준일 · 조각 목록 | `https://daewoong-axtf.github.io/ax-kit/guides/index.json` | `application/json` — `guides["safety-rules"]`의 `latest`, `versions[].updatedAt` · `path` · `guidePath` · `files` |

```bash
curl https://daewoong-axtf.github.io/ax-kit/guides/index.json
curl https://daewoong-axtf.github.io/ax-kit/guides/safety-rules/latest.md
```

- 릴리즈 뒤 Pages 게시에 1~2분, 응답 캐시(`Cache-Control: max-age=600`)로 최대 10분이 더 걸린다.
- 버전과 원문을 정확히 맞춰 보이려면 `index.json`을 먼저 받고 그 안의 `path`로 원문을 받는다. `latest.md`를 따로 받으면 릴리즈 직후 잠깐 버전이 어긋날 수 있다.
- 서버에서 받아 캐시하고, 받지 못하면 저장해 둔 사본을 보이는 것을 권한다. AX Desk가 이렇게 한다(5분 캐시).

요청 · 응답 형식과 호출 예시는 [safety-rules/API.md](safety-rules/API.md).

## 폴더 구성

```
rules/safety-rules/
  parts/                      정본. 규칙은 여기서만 고친다
    WORKFLOW.md               늘 읽음. 작업 방식 — 상황별 규칙 파일 표, 적용 대상과 기술 스택, 스택 판별, AX 검사 시점, 개발 순서, 규격화 원칙
    SECURITY.md               늘 읽음. 공통 규칙 1~17번
    COMMIT.md                 늘 읽음. 커밋 규칙
    STACK-TS.md               코드를 다룰 때 그 스택 하나. TypeScript + React(Next.js) 규칙 (TS-1~TS-10)
    STACK-PY.md               코드를 다룰 때 그 스택 하나. Python + FastAPI 규칙 (PY-1~PY-10)
    STACK-JV.md               코드를 다룰 때 그 스택 하나. Java·Kotlin + Spring Boot 규칙 (JV-1~JV-10)
    AX-CHECK.md               상황별. 검사·점검 요청 등 — 채점 방법, 리포트 양식, 마이그레이션 대화, 리팩토링, 핸드오프
    REFACTOR.md               상황별. 리팩토링할 때 — 규격화와 리팩토링, 테스트가 없는 프로젝트, 코드 악취와 대응 기법
    DATABASE.md               상황별. DB를 쓰는 기능을 만들거나 고칠 때 — 내 PC의 PostgreSQL, 연결, 테이블 구조 바꾸기, 데이터 넣기
    MIGRATE-SQLITE.md         상황별. SQLite를 발견했을 때 — SQLite를 PostgreSQL로 옮기기
    MIGRATE-MYSQL.md          상황별. MySQL·MariaDB를 발견했을 때 — MySQL·MariaDB를 PostgreSQL로 옮기기
    MIGRATE-MONGODB.md        상황별. MongoDB를 발견했을 때 — MongoDB를 PostgreSQL로 옮기기
  setup-prompt.md             설치 지시문. AX Desk에 보이는 원문. {{REPOSITORY}} · {{REF}} · {{GUIDE_URL}}은 Pages에 올릴 때 태그로 채운다
  daewoong-coding-guide.md    통합본. 조각을 위 순서로 합친 생성 파일 — 직접 고치지 않는다. 첫머리 버전 · 기준일은 release-please가 올린다
  version.txt                 지금 버전. release-please가 올린다 — 직접 고치지 않는다
  CHANGELOG.md                변경 기록. release-please가 쓴다 — 직접 고치지 않는다
  API.md                      다른 서비스에서 받아 쓰는 방법
```

- **설치 지시문**은 현업이 AX Desk에서 복사하거나 받아 AI에게 붙여 넣는 글이다. AI가 이 저장소를 그 태그로 받아 조각을 앱에 넣는다.
- **통합본**은 조각을 합친 원페이지다. 저장소를 받을 수 없을 때의 대체 수단이다. `/rules:safety-rules` 플러그인은 설치 지시문과 같은 결과(조각 전부 + 진입 파일 블록 + `docs/safety-rules.md`)를 만들고, 예전에 넣은 통합본은 조각으로 바꾼다.
- **조각**은 앱 저장소에 파일을 나눠 넣는 서비스(AppHub)가 받아 쓴다. `WORKFLOW.md`·`SECURITY.md`·`COMMIT.md`는 대화마다 늘 읽고, 나머지는 `WORKFLOW.md`의 "상황별 규칙 파일" 표에 적힌 상황이 되면 에이전트가 파일을 열어 읽는다.
- 둘은 같은 내용이고 버전도 하나다(`safety-rules-vX.Y.Z`). 조각마다 따로 버전을 매기지 않는다.

## 고치고 배포하기

사람이 하는 일은 **1 · 2 · 4번**뿐이다. 나머지는 자동이다.

```
1. parts/ 의 조각을 고친다
2. 커밋 → PR → main에 머지        커밋할 때 통합본이 자동으로 다시 만들어진다
3. (자동) 릴리즈 PR이 생긴다       새 버전 · 변경 기록 · 통합본의 버전과 기준일이 들어 있다
4. 릴리즈 PR의 Check가 통과했는지 확인하고 머지
5. (자동) 태그 safety-rules-vX.Y.Z → Pages 게시 → 15분 안에 AX Desk에 새 버전이 보인다
```

### 1. 조각을 고친다

`parts/` 안의 파일만 고친다. `daewoong-coding-guide.md`를 직접 고치면 다음 빌드에서 지워진다.

- 다른 조각의 내용은 규칙 번호(`10번`, `TS-1`)나 절 이름(`"스택 판별"`)으로 가리킨다. 통합본에서도 조각에서도 통하는 말이어야 한다.
- **상황별 조각은 파일 이름으로 연결한다.** Codex처럼 `@파일` 가져오기가 없는 도구에서는 에이전트가 파일을 직접 열어야 하므로, 어떤 상황에서 어느 파일을 여는지가 파일 이름으로 이어져야 한다.
  - `WORKFLOW.md`의 "상황별 규칙 파일" 표에 상황(요청 문구 · 발견 조건) → 열 파일 이름 → 그 파일의 내용을 적는다. 상황별 조각을 더하면 이 표에 행을 더한다.
  - 그 규칙이 원래 있던 자리(예: "작업을 마칠 때", 13번의 SQLite 금지)에도 "`○○.md`를 연다"를 한 줄 남긴다. 어느 경로로 읽어도 파일로 이어지게 한다.
  - 다른 조각의 내용을 열어 봐야 하는 곳은 절 이름과 함께 파일 이름을 쓴다(예: `` `REFACTOR.md`의 "테스트가 없는 프로젝트" ``).
  - 상황별 조각 맨 위에는 언제 읽는 부분인지와, 늘 읽는 조각(`WORKFLOW.md`·`SECURITY.md`·`COMMIT.md`)과 함께 적용된다는 것을 적는다.
  - 통합본 첫머리 표에 부분마다 조각 파일 이름이 찍히므로 통합본에서도 파일 이름으로 그 부분을 찾을 수 있다. 조각에 적은 파일 이름이 실제 조각인지는 `pnpm test`가 확인한다.
- 규칙 전체를 가리킬 때 "이 파일"이라고 쓰지 않는다. 조각으로 나눠 넣으면 그 조각 하나만 뜻하게 된다. "이 규칙"으로 쓴다. 조각 자신을 가리킬 때는 "이 부분"으로 쓴다.
- 버전과 기준일은 조각에 적지 않는다. 빌드가 통합본 첫머리에 찍는다.
- 조각을 더하거나 이름을 바꾸면 `scripts/build-rules.ts`의 `PARTS`(합치는 순서, 통합본 첫머리 표), `safety-rules/setup-prompt.md`와 `/rules:safety-rules` 스킬(`plugins/rules/skills/safety-rules/SKILL.md`)의 조각 목록, 이 README의 폴더 구성, `safety-rules/API.md`의 조각 표도 고친다. 받는 쪽(AppHub)이 조각을 이름으로 받아 넣으므로 계약 변경이다. `feat!:`로 커밋하고 `BREAKING CHANGE:` 꼬리말에 바뀐 조각 이름·개수와 받는 쪽이 할 일을 적는다.

### 2. 커밋하고 main에 머지한다

커밋하면 훅(`.husky/pre-commit`)이 통합본을 다시 만들어 같은 커밋에 넣는다. 훅이 돌지 않는 환경(GitHub 웹 편집 등)이면 직접 돌린다.

```bash
pnpm build:rules   # parts/ → daewoong-coding-guide.md
pnpm test          # 통합본이 조각과 어긋나면 여기서 실패한다
```

**커밋 타입이 버전을 정한다.** 규칙 문장을 고쳤는데 `docs:`로 커밋하면 릴리즈되지 않는다.

| 커밋 | 버전 | 예 |
| --- | --- | --- |
| `feat:` | 마이너 (1.0.0 → 1.1.0) | 규칙 추가, 규칙의 뜻이 바뀌는 변경 |
| `fix:` | 패치 (1.0.0 → 1.0.1) | 문구 다듬기, 오탈자 |
| `feat!:` | 메이저 (1.0.0 → 2.0.0) | 기존 규칙을 지우거나 뒤집는 변경 |
| `docs:` · `chore:` | 릴리즈하지 않음 | 이 README, `API.md`, 빌드 스크립트 수정 |

한 PR에서 `design-system/`과 `rules/`를 함께 고치면 두 폴더의 버전이 모두 오른다. 폴더별로 PR을 나눈다.

### 3. 릴리즈 PR이 생긴다 (자동)

`main`에 머지하면 release-please가 `chore: safety-rules X.Y.Z 릴리즈` PR을 만든다. 이미 열려 있으면 갱신한다. 이 PR 커밋 하나에 `version.txt` · `CHANGELOG.md`와 함께 통합본 첫머리의 `(vX.Y.Z)`와 `기준일`이 새 값으로 들어간다. 손으로 고칠 것은 없다.

- 통합본 첫 줄과 기준일 줄 끝의 `<!-- x-release-please-version -->` · `<!-- x-release-please-date -->`가 release-please에게 바꿀 줄을 알려 주는 표지다(`release-please-config.json`의 `extra-files`). `pnpm build:rules`가 늘 붙여 만든다.
- 표지는 저장소 사본에만 있다. Pages에 올릴 때 떼므로 받는 쪽(AX Desk · AppHub · `/rules:safety-rules`)이 보는 첫 줄은 `# AI로 만든 웹앱 최소 안전 규칙 (vX.Y.Z)` 그대로다.
- 기준일은 release-please가 릴리즈 PR을 만들거나 갱신한 날(UTC)이다.
- 이어서 Release 워크플로가 이 PR 브랜치에서 `Check`(가드 테스트 · 생성 파일 차이)를 돌리고, 결과를 커밋 상태 `check`로 PR에 붙인다. 승인 대기로 보이는 실행은 승인하지 않아도 된다.

### 4. 릴리즈 PR을 머지한다

PR에서 아래를 확인하고 머지한다. 여러 변경을 모아 한 번에 내보내려면 머지하지 않고 두면 된다. `main`에 변경이 쌓일 때마다 PR이 갱신된다.

- 버전이 뜻한 대로 올랐는가 (`version.txt`)
- `CHANGELOG.md`에 이번 변경이 적혔는가
- `daewoong-coding-guide.md` 첫머리가 새 버전인가
- PR의 `check`가 통과했는가 — 실패했거나 아직 없으면 머지하지 않는다

### 5. 게시된다 (자동)

`safety-rules-vX.Y.Z` 태그와 GitHub Release가 생기고 Pages에 설치 지시문 · 통합본 · 조각이 올라간다. 설치 지시문의 ref는 그 태그로 채워진다. AX Desk는 게시물을 5분마다 다시 읽는다. Pages 캐시까지 합쳐 머지 후 15분 안에 새 버전이 보인다. AX Desk를 다시 배포할 필요는 없다.

```bash
curl https://daewoong-axtf.github.io/ax-kit/guides/index.json   # latest가 새 버전인지 확인
```

### 막혔을 때

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| `pnpm test`가 "통합본은 조각을 합친 결과와 같다"에서 실패 | 조각만 고치고 통합본을 다시 만들지 않았다 | `pnpm build:rules` 뒤 통합본을 함께 커밋 |
| `main`에서 "통합본의 버전은 version.txt와 같다"가 실패하고 태그가 생기지 않음 | 통합본 첫머리의 release-please 표지가 지워졌거나 `version.txt`를 손으로 고쳤다 | `main`에서 `pnpm build:rules` 뒤 `chore:`로 커밋해 올리면 릴리즈가 이어진다 |
| 릴리즈 PR에 `check`가 없음("Expected") | Release 워크플로의 `check-release-prs`나 Check 워크플로의 `report-release-check`가 돌지 않았다 | Actions에서 Check 워크플로를 그 PR 브랜치로 직접 실행한다(Run workflow → 브랜치 선택) |
| 머지했는데 릴리즈 PR이 생기지 않음 | 커밋 타입이 `docs:` · `chore:`이거나 `rules/safety-rules/` 밖만 고쳤다 | `feat:` · `fix:` 커밋으로 조각을 고친다 |
| 릴리즈했는데 AX Desk에 옛 버전이 보임 | 캐시(최대 15분) | 기다린다. 그래도 그대로면 Actions의 Pages 워크플로가 성공했는지 본다 |
