---
name: safety-rules
description: AI로 만든 웹앱 최소 안전 규칙의 조각 파일(WORKFLOW.md · SECURITY.md · COMMIT.md 등)을 프로젝트에 넣거나 최신 버전으로 올린다. 사용자가 /rules:safety-rules · /safety-rules라고 하거나 "최소 안전 규칙 넣어줘", "안전 규칙 적용해줘", "안전 규칙 최신 버전으로 올려줘", "코딩 가이드 업데이트해줘"라고 할 때 쓴다. 자동으로는 쓰지 않는다.
---

# safety-rules

「AI로 만든 웹앱 최소 안전 규칙」을 프로젝트에 넣는다. 이미 들어 있으면 최신 버전으로 올린다. 명령은 하나이고, 처음 넣는지 올리는지는 프로젝트를 보고 정한다.

결과는 AX Desk의 설치 지시문(`https://daewoong-axtf.github.io/ax-kit/guides/safety-rules/latest.md`, 원본 `rules/safety-rules/setup-prompt.md`)을 AI에게 붙여 넣었을 때와 같다. 규칙을 조각 파일 아홉 개로 프로젝트 맨 위 폴더에 두고, 진입 파일이 그중 `WORKFLOW.md` · `SECURITY.md` · `COMMIT.md`를 늘 읽게 한다. 둘 중 어느 쪽으로 넣은 프로젝트든 다른 쪽이 그대로 이어받는다. 서로 되돌리지 않는다.

규칙의 내용은 이 스킬에 복사해 두지 않는다. 릴리즈된 태그의 조각을 받아 그대로 넣는다.

## 부르는 법

| 어디서 | 설치 | 부르기 |
| --- | --- | --- |
| Claude Code | `/plugin install rules@ax-kit` | `/rules:safety-rules` |
| Codex · Grok Build · Antigravity 등 이 스킬만 설치한 곳 | `npx skills add daewoong-axtf/ax-kit --skill safety-rules` | `/safety-rules`, 또는 아래처럼 말로 시킨다 |

어디서든 "최소 안전 규칙 넣어줘", "안전 규칙 최신 버전으로 올려줘"라고 말해도 된다.

## 위치

| 무엇 | 위치 |
| --- | --- |
| 버전 목록 | `https://daewoong-axtf.github.io/ax-kit/guides/index.json`의 `guides["safety-rules"]` — `latest`, `versions[].version` · `files` |
| 규칙 조각 | 저장소 `https://github.com/daewoong-axtf/ax-kit`의 태그 `safety-rules-v<버전>` 안 `rules/safety-rules/parts/` |
| 변경 기록 | `https://raw.githubusercontent.com/daewoong-axtf/ax-kit/main/rules/safety-rules/CHANGELOG.md` |
| 프로젝트의 규칙 조각 | 프로젝트 맨 위 폴더의 `WORKFLOW.md`, `SECURITY.md`, `COMMIT.md`, `STACK-TS.md`, `STACK-PY.md`, `STACK-JV.md`, `AX-CHECK.md`, `REFACTOR.md`, `MIGRATE-SQLITE.md` |
| 프로젝트의 적용 기록 | 프로젝트의 `docs/safety-rules.md` |
| 프로젝트의 진입 파일 | 프로젝트 맨 위 폴더의 `CLAUDE.md` · `AGENTS.md` |

프로젝트 맨 위 폴더는 `git rev-parse --show-toplevel`이 알려 주는 폴더다. git 저장소가 아니면 지금 폴더다. 프론트엔드와 백엔드가 한 저장소에 있어도 조각은 맨 위에 한 벌만 둔다.

진입 파일이 다른 진입 파일(`CLAUDE.md` · `AGENTS.md` · `GEMINI.md`)로 가는 심볼릭 링크이거나 `@` 줄로 그 파일을 불러오면, 그 파일도 이 진입 파일의 일부로 본다. 그 밖의 파일(`@README.md`, `@docs/…` 등)을 불러오는 `@` 줄은 블록을 넣을 곳을 정할 때 따라가지 않는다. 예전 버전이 `GEMINI.md`에 블록을 넣어 두고 `AGENTS.md` → `GEMINI.md` 심볼릭 링크나 `CLAUDE.md`의 `@GEMINI.md` 줄로 이어 둔 프로젝트가 있다. 이때 `GEMINI.md`는 그 진입 파일의 일부다. 어느 진입 파일도 불러오지 않는 `GEMINI.md`는 진입 파일로 보지 않는다(6번).

예전 방식의 한 파일 통합본은 첫 줄이 `# AI로 만든 웹앱 최소 안전 규칙 (vX.Y.Z)`인 파일이다. 예전 이 스킬은 그것을 `daewoong-coding-guide.md`로 넣었다. 이제는 넣지 않고, 있으면 조각으로 바꾼다(5번).

## 진입 파일 블록

진입 파일에 넣는 블록이다. 설치 지시문 4번이 넣는 제목 · 규칙 줄과 한 글자도 다르지 않게 쓴다.

```markdown
## 최소 안전 규칙

작업 전에 WORKFLOW.md, SECURITY.md, COMMIT.md를 처음부터 끝까지 읽고 따른다. 나머지 조각(STACK-TS.md, STACK-PY.md, STACK-JV.md, AX-CHECK.md, REFACTOR.md, MIGRATE-SQLITE.md)은 WORKFLOW.md의 '상황별 규칙 파일' 표와 '스택 판별'에 따라 그 상황이 되면 연다. 이 규칙 파일들은 고치지 않는다.
```

`CLAUDE.md`(Claude Code)에 넣을 때만 그 아래에 빈 줄 하나를 두고 세 줄을 더한다. 대화마다 세 조각을 불러온다.

```markdown
@WORKFLOW.md
@SECURITY.md
@COMMIT.md
```

## 순서

1~4번은 읽고 정하기만 한다. 프로젝트의 파일은 5번부터 쓴다.

1. **넣을 버전을 정한다.** `curl -fsSL`로 버전 목록을 받는다. 사용자가 버전을 말했으면 `versions`에서 그 버전을, 말하지 않았으면 `latest`와 같은 버전을 찾는다. 목록에 없거나 3.0.0보다 낮은 버전(조각 아홉 개가 없다)이면 넣을 수 있는 버전을 알려 주고 멈춘다. 넣을 ref는 `safety-rules-v<버전>`이다.

2. **프로젝트에 지금 있는 버전을 읽는다.** 맨 위 폴더에서 아래를 차례로 본다.
   - `docs/safety-rules.md`가 있으면 거기 적힌 ref의 버전이 지금 버전이다.
   - `APPHUB.md`가 있고 맨 위 조각에 AppHub 잠금 안내가 있으면 **AppHub가 관리하는 앱**이다. AppHub가 넣은 조각은 AppHub에서 올린다.
   - `daewoong-coding-guide.md`가 있고 첫 줄이 통합본 모양이면 **통합본 방식**이다. 그 첫 줄의 버전이 지금 버전이다.
   - 없는데 `CLAUDE.md` · `AGENTS.md` 중 하나의 첫 줄이 통합본 모양이면 **옛 방식**이다. 링크 대상이나 `@` 줄로 불러오는 파일의 첫 줄이 그 모양이어도 같다. 여기서는 진입 파일이 아닌 파일도 따라가 본다. 규칙 원문의 이름을 바꿔 진입 파일로 쓴 것이다. 그 첫 줄의 버전이 지금 버전이다.
   - 모두 아니면 처음 넣는 것이다.

3. **같은 버전이면 멈춘다.** 지금 버전이 넣을 버전과 같고, 조각 아홉 개가 받은 조각과 같으며, 진입 파일에 블록이 있으면(또는 `APPHUB.md`가 세 조각을 불러오면) "이미 <버전>이다"라고 알리고 멈춘다. 지금 버전이 넣을 버전보다 높으면 내리는 것이 맞는지 사용자에게 묻는다.

4. **조각을 임시 폴더로 받는다.** 임시 폴더는 하나만 만들고, 출력된 경로를 적어 둔다. 명령마다 셸이 새로 뜨면 변수는 사라지므로 뒤 단계에서는 적어 둔 경로를 그대로 쓴다.
   ```
   TMP=$(mktemp -d) && echo "$TMP" && git clone --depth 1 --branch safety-rules-v<버전> https://github.com/daewoong-axtf/ax-kit.git "$TMP/ax-kit" && git -C "$TMP/ax-kit" rev-parse HEAD && ls "$TMP/ax-kit/rules/safety-rules/parts"
   ```
   커밋 값을 적어 둔다. `parts/`에 위 표의 아홉 파일이 없으면 넣지 않는다.

   옛 방식 · 통합본 방식이면 지금 버전의 통합본도 같은 임시 폴더에 `old.md`로 받아(버전 목록에서 그 버전의 `guidePath`, 없으면 `path`) 그 파일과 `diff`한다. 다른 곳이 있으면 프로젝트에서 손댄 것이다. 원문에 없던 줄을 더한 것은 **덧붙인 내용**, 원문의 줄을 바꾸거나 지운 것은 **규칙을 고친 것**으로 나눈다. 지금 버전의 통합본을 받지 못했으면 그 파일 전체를 프로젝트에서 고친 것으로 본다.

5. **조각을 넣는다.** 받은 `rules/safety-rules/parts/`의 아홉 파일을 맨 위 폴더에 같은 이름으로 복사한다. 내용은 한 글자도 고치지 않는다. 이름을 바꾸지 않고 모두 함께 둔다.
   - 같은 이름의 파일이 없거나 내용이 같으면 그대로 복사한다.
   - AppHub가 넣은 조각(맨 위에 잠금 안내가 있는 파일)은 AppHub가 관리한다. 바꾸지 말고 8번 보고에 적는다.
   - 이전 버전의 이 규칙 조각이면 새 버전으로 바꾼다. `docs/safety-rules.md`에 기록된 조각이거나, 첫 줄 제목이 받은 조각의 첫 줄과 같으면 이전 버전 조각으로 본다.
   - 그 밖에 내용이 다른 파일은 덮어쓰지 말고 무슨 파일인지 사용자에게 묻는다. GitHub 보안 정책으로 흔히 쓰는 `SECURITY.md`가 그런 예다. 답을 받기 전에는 그 파일을 쓰지 않는다.
   - **통합본 방식이면** `daewoong-coding-guide.md`를 지운다. 4번에서 덧붙인 내용이 나왔으면 지우기 전에 그 내용을 사용자에게 보여 주고 한 번 묻는다 — 진입 파일의 블록 아래에 남길지, 버릴지. 규칙을 고친 것은 남기지 않는다. 어느 줄이 어떻게 달랐는지 보고에 적는다.

6. **진입 파일에 블록을 넣는다.** 「진입 파일 블록」을 넣는다.
   - 어느 파일에 넣는가: `CLAUDE.md` · `AGENTS.md` 중 프로젝트에 있는 것 모두. 한 진입 파일이 다른 진입 파일을 불러오면(`@AGENTS.md` 줄이 있거나 심볼릭 링크, 「위치」) 불러오는 대상에만 넣는다. 진입 파일이 아닌 파일(`@README.md`, `@docs/…` 등)을 불러오는 줄은 따지지 않는다. 그 파일에는 넣지 않는다. 불러오는 쪽에 다른 내용이 더 있어도 같다. 둘 다 없으면 지금 이 스킬을 따르고 있는 도구의 진입 파일을 만들어 넣는다 — Claude Code는 `CLAUDE.md`, 그 밖의 도구(Codex · Grok Build · Antigravity 등)는 `AGENTS.md`.
   - `APPHUB.md`가 있으면 그 파일이 세 조각을 불러오므로 넣지 않는다.
   - `GEMINI.md`는 새로 만들지 않는다. 어느 진입 파일도 불러오지 않는 `GEMINI.md`에는 블록을 넣지 않고, 예전 버전이 넣은 블록이 있으면 지우지 않고 그대로 둔다.
   - 다만 `CLAUDE.md` · `AGENTS.md`가 심볼릭 링크나 `@GEMINI.md` 줄로 `GEMINI.md`를 불러오면 `GEMINI.md`는 그 진입 파일의 일부다(「위치」). 위의 '불러오는 대상에만 넣는다'를 그대로 따른다. 링크를 끊어 일반 파일로 바꾸거나 불러오는 쪽에 블록을 따로 더하지 않는다. 블록을 더하면 같은 규칙이 두 번 읽히고, 링크를 끊으면 이어 둔 두 파일이 갈라진다.
   - 어디에 넣는가: 파일 첫 줄이 `# `로 시작하는 제목이면 그 바로 아래, 아니면 맨 위. 블록 앞뒤는 빈 줄 하나로 띄운다. 이미 있는 내용은 지우거나 옮기지 않는다.
   - 블록의 규칙 줄이 이미 있으면 넣지 않는다. 링크 대상과 `@` 줄로 불러오는 파일까지 따라가 본다. `CLAUDE.md`에 `@WORKFLOW.md` · `@SECURITY.md` · `@COMMIT.md` 줄이 없으면 그것만 더한다.
   - **통합본을 가리키던 줄은 바꾼다.** 예전 이 스킬이 넣은 블록(`## 최소 안전 규칙` 아래 "작업을 시작하기 전에 `daewoong-coding-guide.md`를 처음부터 끝까지 읽고 항상 따른다…" 줄과 `@daewoong-coding-guide.md` 줄)이나 그 밖에 `daewoong-coding-guide.md`를 가리키는 줄은 블록의 규칙 줄(과 `CLAUDE.md`면 세 `@` 줄)로 바꾼다. 제목이 이미 있으면 다시 넣지 않는다.
   - **옛 방식이면** 진입 파일 안의 규칙 원문을 블록으로 바꾼다. 4번에서 덧붙인 내용이 나왔으면 바꾸기 전에 그 내용을 사용자에게 보여 주고 한 번 묻는다 — 블록 아래에 남길지, 버릴지. 답을 받기 전에는 진입 파일을 쓰지 않는다. 규칙을 고친 것은 남기지 않는다. 어느 줄이 어떻게 달랐는지 보고에 적는다. 불러오는 `GEMINI.md`가 옛 방식이면 `GEMINI.md` 안의 규칙 원문을 블록으로 바꾼다.
   - 어느 진입 파일도 불러오지 않는 `GEMINI.md`의 첫 줄이 통합본 모양이면 고치지 않고 8번 보고에 적는다.

7. **기록하고 임시 폴더를 지운다.** `docs/safety-rules.md`에 저장소 주소, ref, 커밋 값, 적용한 날, 복사한 조각과 바꾸지 않은 조각, 규칙을 넣은 진입 파일을 기록한다. 이미 있으면 새 값으로 바꾼다. 설치 지시문이 쓰는 기록과 같은 파일 · 같은 항목이다. 그다음 4번에서 적어 둔 경로 하나만 `rm -rf "<그 경로>"`로 지운다. 중간에 멈출 때도 지운다. `tmp.*` 같은 와일드카드로 지우지 않는다. 임시 폴더에는 다른 프로그램의 파일도 있다.

8. **보고한다.**
   - 처음 넣었는지 올렸는지, 버전(`3.0.3 → 3.1.0`)과 커밋 값
   - 만들거나 바꾼 파일, 지운 파일(`daewoong-coding-guide.md`), 덮어쓰지 않고 물어본 파일, 바꾸지 않은 AppHub 조각
   - 올렸으면 그사이 바뀐 것: 변경 기록을 받아 지금 버전 다음부터 넣은 버전까지의 항목을 쉬운 말로 요약한다. 받지 못하면 `https://github.com/daewoong-axtf/ax-kit/releases`를 알려 준다
   - 새 규칙은 **새 대화부터** 읽힌다. 이 대화에서 작업을 이어 가려면 `WORKFLOW.md` · `SECURITY.md` · `COMMIT.md`를 지금 읽고 따른다
   - 커밋하지 않았다는 것. 커밋할 파일 목록을 알려 준다
   - 어느 진입 파일도 불러오지 않는 `GEMINI.md`에 옛 버전 규칙 원문이 남아 있으면(6번): "`GEMINI.md`에 옛 버전(<버전>) 규칙이 남아 있다. `GEMINI.md`도 읽는 도구에서는 새 규칙과 함께 읽혀 충돌할 수 있다. 지울지는 사용자가 정한다"

## 멈출 때

- 버전 목록이나 저장소를 받지 못하면 규칙을 기억으로 쓰지 않는다. 받지 못한 이유를 알리고 멈춘다. 프로젝트의 파일은 그대로 둔다. 대신 쓸 수 있는 한 파일 통합본 주소(버전 목록의 `guidePath`, 최신은 `https://daewoong-axtf.github.io/ax-kit/guides/safety-rules/latest/daewoong-coding-guide.md`)를 알려 준다.
- 맨 위 폴더에 통합본 모양이 아닌 `daewoong-coding-guide.md`가 있으면 지우지 않는다. 무슨 파일인지 사용자에게 묻는다.

## 하지 않는 것

- 사용자가 요청하지 않았는데 규칙을 넣거나 올리지 않는다.
- 규칙 조각을 고치거나, 줄이거나, 일부만 넣지 않는다. 통합본 `daewoong-coding-guide.md`를 새로 넣지 않는다.
- 진입 파일에 있던 프로젝트 고유 내용을 묻지 않고 지우지 않는다.
- AppHub가 넣은 조각과 `APPHUB.md`를 바꾸지 않는다.
- 새 규칙에 맞춰 코드를 고치지 않는다. 규칙 파일을 넣는 데서 끝낸다. 고칠 곳이 보이면 보고에 적는다.
- 사용자가 요청하지 않으면 커밋하거나 푸시하지 않는다.
