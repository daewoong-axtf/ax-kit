# SQLite를 PostgreSQL로 옮기기

이 부분은 SQLite를 쓰는 앱을 PostgreSQL로 옮기는 순서다. 아래 상황이 되면 처음부터 끝까지 읽고 그대로 따른다.

- 코드·설정·파일에서 SQLite를 쓴 흔적을 발견했다. SQLite 드라이버·패키지(`sqlite3`, `better-sqlite3`, `sqlite-jdbc` 등), `.db`·`.sqlite` 파일, `sqlite:` 연결 문자열, ORM의 SQLite 방언 설정이 대상이다.
- AX 검사에서 SQLite 때문에 공통 13번이 미달이다.
- 사용자가 SQLite를 쓰는 앱의 DB를 PostgreSQL로 바꿔 달라고 요청했다.

작업 방식(`WORKFLOW.md`)·공통 규칙(`SECURITY.md`)·커밋 규칙(`COMMIT.md`)과 해당 스택 규칙을 함께 적용한다. 이 부분은 그 규칙을 대신하지 않는다. DB 전환은 큰 변경이므로 `REFACTOR.md`와 `DATABASE.md`도 함께 연다.

13번에 따라 SQLite는 쓰지 않는다. SQLite를 쓰는 앱은 사용자가 따로 요청하지 않아도 에이전트가 아래 순서로 PostgreSQL로 옮긴다. 사용자는 개발자가 아닐 수 있으므로 명령과 설정은 에이전트가 실행하고, 사용자에게는 결과와 확인이 필요한 것만 쉬운 말로 알린다. DB 전환은 `REFACTOR.md`의 "규격화와 리팩토링"이 말하는 큰 변경이므로 한 단계씩 하고 단계마다 테스트를 실행한 뒤 커밋한다.

1. 찾기: SQLite를 쓴 흔적을 찾는다. SQLite 드라이버·패키지(`sqlite3`, `better-sqlite3`, `sqlite-jdbc` 등), `.db`·`.sqlite` 파일, `sqlite:` 연결 문자열, ORM의 SQLite 방언 설정이 대상이다. 찾으면 어디에 쓰이는지와 데이터가 들어 있는지를 쉬운 말로 알린다.
2. 계획 설명과 확인: 무엇이 바뀌는지(DB 종류, 연결 설정, 필요하면 데이터 이동)와 사용자가 할 일을 설명하고 확인을 받은 뒤 시작한다. 확인 없이 데이터를 지우거나 덮어쓰지 않는다(7번).
3. 내 PC의 PostgreSQL 준비: `DATABASE.md`를 열어 "내 PC에서 개발하기"대로 PostgreSQL 18을 켜고, "연결"대로 접속 정보를 `DB_HOST`·`DB_PORT`·`DB_NAME`·`DB_USER`·`DB_PASSWORD`로 읽게 한다. 명령은 에이전트가 안내하거나 실행한다.
4. 스키마 옮기기: ORM 방언과 드라이버를 PostgreSQL용으로 바꾸고, Alembic(PY-3)이나 Flyway(JV-3)로 PostgreSQL용 마이그레이션을 새로 만든다. 만드는 방법은 `DATABASE.md`의 "테이블 구조 바꾸기"를 따른다. SQLite와 달라서 깨지기 쉬운 것을 점검한다: 날짜·시간 타입, 불리언, 자동 증가 ID, 대소문자 구분 비교, SQLite 전용 문법.
5. 데이터 옮기기: 기존 `.db`에 남길 데이터가 있으면 PostgreSQL로 옮기고, 테이블별 건수를 옮기기 전과 비교해 사용자에게 알린다. 원본 `.db` 파일은 지우지 않고 보관·삭제를 사용자에게 맡긴다. `.db` 파일은 커밋하지 않는다(3번).
6. 확인: 앱 실행과 테스트를 PostgreSQL로 돌려 통과를 확인한다. 통과하면 SQLite 의존성, 설정, 안 쓰는 코드를 지우고 `README.md`에 DB 실행 방법과 `DB_HOST`·`DB_PORT`·`DB_NAME`·`DB_USER`·`DB_PASSWORD` 항목을 적는다.
