# AGENTS.md

이 저장소는 폴더마다 따로 버전을 매긴다. 고치는 폴더의 안내를 먼저 읽는다.

| 폴더 | 내용 | 먼저 읽을 것 |
| --- | --- | --- |
| `design-system/` | Daewoong Design System | [design-system/design/README.md](design-system/design/README.md) — 읽는 순서, 정본 우선순위(`tokens.json` > `components/<name>.md` > `catalog.html`), 금지사항 |
| `server-logger/` | FE(Next.js) 서버 로그 공통 코드 | [server-logger/README.md](server-logger/README.md) — 받는 저장소가 `src/log.ts` 한 파일을 복사한다. import를 더하지 않고, 앱마다 다른 것은 옵션으로 둔다 |
| `rules/` | AI 코딩 규칙 원문 | [rules/README.md](rules/README.md) — 폴더 구성, 고치고 배포하는 순서 |
| `plugins/` | 팀 Claude 스킬(플러그인 마켓플레이스) | [plugins/README.md](plugins/README.md) — 추가하는 법. 스킬 원문은 받은 그대로 넣는다 |

- `design-system/design/tokens.css`는 생성 파일이다. 직접 고치지 말고 `design-system/design/tokens.json`을 고친 뒤 `pnpm -C design-system build:tokens`.
- `design-system/src/lib/dw-messages.ts`, `design-system/design/js/components.ts`의 `MESSAGES` 구역, `design-system/design/catalog.en.html`도 생성 파일이다. 컴포넌트 문구는 `design-system/design/messages.json`, 카탈로그 영어는 `design-system/design/catalog.en.json`을 고친 뒤 `pnpm -C design-system build`.
- `rules/safety-rules/daewoong-coding-guide.md`는 생성 파일이다. 직접 고치지 말고 `rules/safety-rules/parts/`의 조각을 고친 뒤 `pnpm build:rules`. 버전(`version.txt`)과 `CHANGELOG.md`, 통합본 첫머리의 버전 · 기준일은 release-please가 고친다. 첫머리 두 줄 끝의 `<!-- x-release-please-... -->` 표지는 지우지 않는다.
- 변경 후 루트에서 `pnpm test`(가드 테스트)가 통과해야 한다.
