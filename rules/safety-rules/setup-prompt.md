이 앱에 「AI로 만든 웹앱 최소 안전 규칙」을 넣어줘. 규칙을 조각 파일 열두 개로 앱 맨 위 폴더에 두고, 이 AI가 작업마다 그중 `WORKFLOW.md`, `SECURITY.md`, `COMMIT.md`를 처음부터 끝까지 읽게 해줘. 나머지 조각은 필요한 상황이 되면 연다.

저장소: {{REPOSITORY}}
가져올 위치(ref): {{REF}}

1. 앱 맨 위 폴더를 확인해줘. `git rev-parse --show-toplevel`이 알려 주는 폴더이고, git 저장소가 아니면 지금 폴더다. 프론트엔드와 백엔드가 한 저장소에 있어도 조각은 맨 위에 한 벌만 둔다.
   앱 맨 위 폴더에 `APPHUB.md`가 있으면 AppHub로 만든 앱이다. 조각 복사, 진입 파일 등록, `docs/safety-rules.md` 기록을 모두 건너뛰고, 예전 통합본 삭제를 포함해 어떤 파일도 바꾸지 않는다. 사용자에게 "이 앱의 규칙 파일은 AppHub가 관리하고 최신화한다"고 알리고 끝낸다.
   `APPHUB.md`가 없으면 이 AI가 실제로 읽는 진입 파일을 정하고 2번부터 이어서 해줘. Claude Code는 `CLAUDE.md`, Codex·Grok Build·Antigravity는 `AGENTS.md`다.

2. 저장소를 임시 폴더로 받아줘.
   git clone --depth 1 --branch {{REF}} {{REPOSITORY}}.git <임시 폴더>
   받은 뒤 `git rev-parse HEAD`로 커밋 값을 적어 둬. 받지 못하면 규칙 내용을 추측하거나 넣었다고 말하지 말고, 받지 못한 이유를 사용자에게 알려줘. 대신 쓸 수 있는 한 파일 통합본 주소도 함께 알려줘: {{GUIDE_URL}}

3. 받은 저장소의 `rules/safety-rules/parts/`에 있는 파일 열두 개(`WORKFLOW.md`, `SECURITY.md`, `COMMIT.md`, `STACK-TS.md`, `STACK-PY.md`, `STACK-JV.md`, `AX-CHECK.md`, `REFACTOR.md`, `DATABASE.md`, `MIGRATE-SQLITE.md`, `MIGRATE-MYSQL.md`, `MIGRATE-MONGODB.md`)를 앱 맨 위 폴더에 같은 이름으로 복사해줘. 조각은 서로를 파일 이름으로 가리키므로 이름을 바꾸지 않고 모두 함께 둔다. 내용은 한 글자도 고치지 않는다.
   - 같은 이름의 파일이 없거나 내용이 같으면 그대로 복사한다. 이전 버전을 쓰던 앱에 없던 조각도 새로 넣는다.
   - 이전 버전의 이 규칙 조각이면 새 버전으로 바꾼다. `docs/safety-rules.md`에 기록된 조각이거나, 첫 줄 제목이 받은 조각의 첫 줄과 같으면 이전 버전 조각으로 본다. `docs/safety-rules.md`에 이 ref보다 높은 버전이 기록돼 있으면 내릴지 먼저 사용자에게 물어본다.
   - 그 밖에 내용이 다른 파일은 덮어쓰지 말고 무슨 파일인지 사용자에게 물어본다. GitHub 보안 정책으로 흔히 쓰는 `SECURITY.md`가 그런 예다.

4. 진입 파일 하나에 `## 최소 안전 규칙` 제목과 그 아래 규칙 한 줄을 병합해줘. 기존 내용은 유지한다. 같은 줄이 이미 있으면 넣지 않는다. 이전 버전이 넣은 규칙 줄("작업 전에 WORKFLOW.md, SECURITY.md, COMMIT.md를 처음부터 끝까지 읽고 따른다."로 시작하고 조각 목록만 다른 줄)이 있으면 더하지 말고 아래 줄로 바꾼다.
   "작업 전에 WORKFLOW.md, SECURITY.md, COMMIT.md를 처음부터 끝까지 읽고 따른다. 나머지 조각(STACK-TS.md, STACK-PY.md, STACK-JV.md, AX-CHECK.md, REFACTOR.md, DATABASE.md, MIGRATE-SQLITE.md, MIGRATE-MYSQL.md, MIGRATE-MONGODB.md)은 WORKFLOW.md의 '상황별 규칙 파일' 표와 '스택 판별'에 따라 그 상황이 되면 연다. 이 규칙 파일들은 고치지 않는다."
   진입 파일이 Claude Code의 `CLAUDE.md`면 그 아래에 `@WORKFLOW.md`, `@SECURITY.md`, `@COMMIT.md`를 한 줄씩 넣어 대화마다 불러오게 해줘.

5. 앱에 한 파일 통합본 `daewoong-coding-guide.md`가 이미 있으면 지워줘. 진입 파일에서 그 파일을 가리키는 줄(`@daewoong-coding-guide.md`, "작업을 시작하기 전에 `daewoong-coding-guide.md`를 처음부터 끝까지 읽고" 같은 줄)은 4번의 규칙으로 바꾼다. 진입 파일 자체가 통합본 원문(첫 줄이 `# AI로 만든 웹앱 최소 안전 규칙`)이면 원문에 없는 내용이 있는지 사용자에게 보여 주고 남길지 물은 뒤 4번의 규칙으로 바꾼다.

6. `docs/safety-rules.md`에 저장소 주소, ref, 커밋 값, 적용한 날, 복사한 조각과 바꾸지 않은 조각, 규칙을 넣은 진입 파일을 기록해줘. 다음에 버전을 올릴 때 이 기록으로 이전 조각을 알아본다.

7. 임시 폴더는 지워줘. 끝나면 넣은 ref와 커밋 값, 복사한 파일, 덮어쓰지 않고 물어본 파일, 바꾼 진입 파일, 지운 파일을 알려줘. 새 규칙은 새 대화부터 읽힌다. 이 대화에서 작업을 이어 가려면 지금 세 파일을 읽고 따른다.

8. 결과를 알린 뒤, 이번에 규칙 파일을 넣거나 바꿨고 앱 코드가 이미 있으며 `reports/`에 AX 검사 리포트가 없으면 아래 문장으로 한 번만 묻는다. 리포트의 위치와 파일 이름은 `AX-CHECK.md`의 "리포트"에 적힌 것을 기준으로 본다.
   > 규칙을 넣었어요. 이미 만든 앱이니 지금 규칙을 얼마나 지키는지 검사해 점수를 알려 드릴까요?
   - 사용자가 답하기 전에는 검사를 시작하지 않는다. 하지 않겠다고 하면 검사하지 않고 끝낸다.
   - 사용자가 좋다고 하면 이 대화에서 `WORKFLOW.md`, `SECURITY.md`, `COMMIT.md`, `AX-CHECK.md`를 처음부터 끝까지 읽고 그 절차대로 검사한다. 검사는 코드를 고치지 않는다. 리팩토링을 시작할지는 `AX-CHECK.md`의 "검사 후 안내"가 묻는 대로 따른다.
   - 앱 코드가 아직 없는 새 앱(규칙 파일과 문서만 있는 폴더 포함), 리포트가 이미 있는 앱, 규칙을 넣지 않고 끝낸 앱에는 묻지 않는다.

질문은 접근 권한, 기존 파일 덮어쓰기·삭제, 8번의 검사 여부처럼 사용자가 정해야 하는 일만 해줘.
