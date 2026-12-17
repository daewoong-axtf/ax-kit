# DB 만들기와 연결

이 부분은 PostgreSQL을 쓰는 앱의 개발 환경, 연결, 테이블 구조 변경, 데이터 넣기를 정한다. 아래 상황이 되면 처음부터 끝까지 읽고 그대로 따른다.

- DB를 쓰는 기능을 만들거나 고친다.
- 테이블이나 열을 만들거나 바꾼다.
- DB 연결을 설정하거나 DB 오류를 고친다.
- 내 PC에 개발용 PostgreSQL을 준비한다.
- DB에 코드표나 업무 데이터를 넣는다.

작업 방식(`WORKFLOW.md`)·공통 규칙(`SECURITY.md`)·커밋 규칙(`COMMIT.md`)과 해당 스택 규칙을 함께 적용한다. 이 부분은 그 규칙을 대신하지 않는다. DB 코드는 백엔드(PY·JV 규칙)에만 둔다. Next.js에서는 DB에 접근하지 않는다(TS-4).

## 내 PC에서 개발하기

이유: 서버(앱허브) DB에는 내 PC에서 접속할 수 없다. 내 PC에서 다른 종류나 다른 버전의 DB를 쓰면 내 PC에서는 되는데 서버에서 깨지는 일이 생긴다.

- 개발은 내 PC의 PostgreSQL 18로 한다. SQLite로 대신하지 않고(13번), 18보다 새 버전도 쓰지 않는다. 테스트용 DB도 18로 맞춘다.
- 서버 DB 주소나 비밀번호를 사용자에게 묻거나 서버 DB에 직접 연결하려고 하지 않는다. 서버에서 잘 동작하는지는 앱허브에 배포해 확인한다.
- 접속 정보는 `.env`에 `DB_HOST`(`localhost`)·`DB_PORT`·`DB_NAME`·`DB_USER`·`DB_PASSWORD`로 두고, `.env.example`에는 값을 비운 항목을 적는다(1번). 서버는 같은 이름으로 서버 값을 넣어 주므로 코드를 고치지 않고 그대로 쓴다.
- Docker를 쓸 수 있으면(`docker --version`) `.env`가 있는 폴더에 아래 파일을 두고 `docker compose up -d`로 켠다. `.env`의 값을 그대로 읽는다.

```yaml
# compose.yaml: 내 PC 개발용
services:
  db:
    image: postgres:18
    ports: ["127.0.0.1:${DB_PORT:-5432}:5432"]
    environment:
      POSTGRES_DB: ${DB_NAME}
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes: ["pgdata:/var/lib/postgresql"]
volumes:
  pgdata:
```

- Docker가 없으면 PostgreSQL 18을 PC에 직접 설치한다. macOS는 Postgres.app이나 Homebrew(`brew install postgresql@18`), Windows는 PostgreSQL 공식 설치 프로그램을 쓴다. 설치한 뒤 `.env`의 이름과 비밀번호로 계정과 DB를 만든다.
- Docker Desktop은 회사에서 쓰려면 유료 라이선스가 필요할 수 있다. 회사 PC에서 써도 되는지 확인되지 않았으므로 새로 설치하라고 안내하지 않는다.
- 설치와 실행은 에이전트가 안내하거나 실행한다. 관리자 권한이 필요한 설치는 먼저 사용자에게 묻는다.
- 다른 버전의 PostgreSQL이 이미 5432 포트를 쓰고 있으면 지우지 않는다. `DB_PORT`를 바꿔 18을 따로 켠다.

## 연결

이유: 서버는 DB 하나를 여러 앱이 나눠 쓴다. 한 앱이 연결을 많이 잡거나 오래 쥐고 있으면 그 앱도 다른 앱도 DB를 쓰지 못한다.

- 접속 정보는 `DB_HOST`·`DB_PORT`·`DB_NAME`·`DB_USER`·`DB_PASSWORD` 다섯 환경 변수로 읽는다. 앱허브는 이 다섯 값을 넣어 주고 `DATABASE_URL`은 넣지 않는다. 이미 `DATABASE_URL`을 읽는 앱은 이 방식으로 바꾼다.
- 계정과 비밀번호를 주소 문자열에 이어 붙이지 않는다. 비밀번호에 든 `@`·`/`·`#` 같은 글자 때문에 주소가 깨진다. 아래 예시처럼 값을 따로 넘긴다.
- 앱이 동시에 여는 연결 수(연결 풀 크기)는 환경 변수 `DB_POOL_SIZE`로 읽고, 값이 없으면 5를 쓴다. 서버 값은 앱허브가 정해 넣는다. 코드에 다른 숫자를 쓰거나 라이브러리 기본값에 맡기지 않는다.
- DB 세션이나 트랜잭션을 연 채로 외부 API나 LLM의 응답을 기다리지 않는다. 필요한 값을 읽어 변수에 담고, 커밋하거나 세션을 닫아 연결을 돌려준 뒤 부른다. 결과를 저장할 때 다시 연다. LLM 응답을 화면에 조금씩 보내는 동안에도 같다.
- 서버 DB는 SSL(암호화 연결)이 아니면 연결을 거부한다. 앱허브가 넣어 주는 값을 그대로 쓰고 코드에서 SSL을 끄거나 다른 방식으로 바꾸지 않는다. 내 PC에는 이 값이 없으며 SSL 없이 연결된다.
  - Python(psycopg)은 `PGSSLMODE`를 스스로 읽으므로 코드에 쓸 것이 없다.
  - Java 드라이버는 `PGSSLMODE`를 읽지 않는다. `DB_SSLMODE`를 주소의 `sslmode`에 넣고, 값이 없으면 `prefer`를 쓴다.

```python
# app/core/config.py
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    db_host: str
    db_port: int = 5432
    db_name: str
    db_user: str
    db_password: SecretStr
    db_pool_size: int = 5


settings = Settings()
```

```python
# app/core/db.py
from sqlalchemy import URL, create_engine

from app.core.config import settings

url = URL.create(
    "postgresql+psycopg",
    username=settings.db_user,
    password=settings.db_password.get_secret_value(),
    host=settings.db_host,
    port=settings.db_port,
    database=settings.db_name,
)
engine = create_engine(url, pool_size=settings.db_pool_size, max_overflow=0)
```

Alembic의 `migrations/env.py`도 이 `engine`을 가져다 쓴다. `str(url)`은 비밀번호를 `***`로 가린 값이라 연결에 쓰지 않는다.

```yaml
# src/main/resources/application.yml (Spring Boot)
spring:
  config:
    import: "optional:file:.env[.properties]" # 내 PC의 .env. 서버에는 없어도 된다
  datasource:
    url: jdbc:postgresql://${DB_HOST}:${DB_PORT}/${DB_NAME}?sslmode=${DB_SSLMODE:prefer}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
    hikari:
      maximum-pool-size: ${DB_POOL_SIZE:5}
      minimum-idle: 1
```

## 테이블 구조 바꾸기

이유: 서버 DB에는 사람이 접속해 테이블을 만들 수 없다. 코드와 함께 배포되는 마이그레이션 파일(테이블을 만들고 바꾸는 순서를 적은 파일)로만 구조가 바뀐다.

| 스택 | 도구 | 파일 위치 | 내 PC에서 적용 | 배포 때 적용 |
| --- | --- | --- | --- | --- |
| Python | Alembic | `migrations/versions/` | `uv run alembic upgrade head` | `Procfile`의 `alembic upgrade head && …`(PY-10) |
| Java·Kotlin | Flyway | `src/main/resources/db/migration/` | 앱을 켜면 적용된다 | 앱이 켜지며 적용된다 |

- 테이블과 열은 마이그레이션 파일로만 만들고 바꾼다. 내 PC에서도 손으로 만들지 않는다. 손으로 만든 테이블은 서버에 없다. 파일은 그 구조를 쓰는 코드와 함께 커밋한다.
- 배포 때 마이그레이션 파일을 자동으로 적용하는 것과 앱이 테이블을 자동으로 만드는 것은 다르다.
  - 마이그레이션 자동 적용은 커밋한 파일을 정한 순서대로 한 번씩 실행하고 기록을 남긴다. 이 방식을 쓴다.
  - SQLAlchemy `create_all`, Hibernate `ddl-auto`의 `create`·`update`는 코드의 모델을 보고 앱이 그때그때 테이블을 만든다. 무엇이 바뀌었는지 남지 않으므로 쓰지 않는다(13번).
- 한 번 배포한 마이그레이션 파일은 고치거나 지우지 않는다. 서버는 이미 적용한 파일을 다시 실행하지 않는다. 바꿀 것이 있으면 새 파일을 추가한다.
- 앱을 이전 버전으로 되돌려도 테이블 구조는 돌아가지 않는다. 그래서 이전 버전의 코드도 새 구조에서 동작해야 한다.
  - 추가 위주로 바꾼다. 이미 있는 테이블에 더하는 열은 비어 있어도 되게 하거나 기본값을 둔다.
  - 열이나 테이블을 지울 때는 배포를 두 번에 나눈다. 첫 배포에서 코드가 그 열을 쓰지 않게 하고(꼭 채워야 하는 열이면 비어 있어도 되게 바꾼다), 다음 배포에서 지운다.
  - 이름을 바꿀 때도 나눈다. 첫 배포에서 새 열을 더해 값을 옮기고 코드가 새 열만 쓰게 한다. 옛 열은 다음 배포에서 위와 같이 지운다.
  - 지우는 마이그레이션은 만들기 전에 사용자 확인을 받는다(7번).
- 마이그레이션이 실패하면 새 버전이 켜지지 않는다. 내 PC에서 적용해 보고, 개발환경에 먼저 배포해 확인한 뒤 운영으로 올린다.
- PostgreSQL 확장(기능을 더하는 모듈)은 마이그레이션 파일에서 `CREATE EXTENSION IF NOT EXISTS`로 켠다. 쓸 수 있는 것은 `pgcrypto`·`uuid-ossp`·`pg_trgm`·`citext`·`hstore`·`unaccent`다.
  - `vector`(pgvector)는 지금 쓸 수 없다. 내 PC에서 되더라도 서버에서는 마이그레이션이 실패해 앱이 켜지지 않는다. 임베딩 검색이나 목록에 없는 확장이 필요하면 만들기 전에 AppHub 담당자에게 확인하도록 사용자에게 안내한다.

## 데이터 넣기

개발환경(dev)과 운영(prod)의 DB는 따로다. 내 PC의 데이터는 서버로 가지 않고, 개발환경에 넣은 데이터는 운영에 없다. 필요한 데이터는 환경마다 넣는다.

| 데이터 | 넣는 방법 |
| --- | --- |
| 코드표, 설정값 | 마이그레이션 파일에 넣어 배포한다 |
| 실제 업무 데이터, 자주 바뀌는 데이터 | 앱 안의 가져오기 화면(엑셀·CSV 업로드)으로 넣는다 |
| 잘못 들어간 데이터 고치기 | 앱 안의 관리 화면에서 고친다 |

- 코드표와 설정값을 넣는 문장은 두 번 실행해도 결과가 같게 쓴다(`INSERT … ON CONFLICT DO NOTHING`). `Procfile`에 데이터를 넣는 명령을 따로 더하지 않는다. 앱허브는 구조 적용 명령 하나와 앱 시작 명령만 받는다.
- 개인정보와 실제 업무 데이터는 마이그레이션 파일이나 코드에 넣지 않는다. 저장소와 배포한 앱에 그대로 남는다(3번, 4번).
- 가져오기 화면과 관리 화면은 관리자만 쓸 수 있게 서버에서 권한을 확인한다(10번). 가져오기는 파일을 통째로 메모리에 올리지 않고 몇백 행씩 나눠 읽고 저장한다(14번). 행마다 값을 검증하고(9번), 같은 파일을 두 번 올려도 데이터가 겹치지 않게 한다(16번).

## AI 코딩 도구에 알려 줄 문장

사용자가 AI 코딩 도구에 DB를 쓰는 기능을 요청하면 아래 문장을 쓰도록 안내한다.

> 이 앱은 PostgreSQL 18을 써. 접속 정보는 `DB_HOST`·`DB_PORT`·`DB_NAME`·`DB_USER`·`DB_PASSWORD` 환경 변수로 읽고, 연결 풀 크기는 `DB_POOL_SIZE`로 읽어(없으면 5). 테이블은 마이그레이션 파일(Python은 Alembic, Spring Boot는 Flyway)로만 만들고, 이미 배포한 파일은 고치지 말고 새 파일을 추가해 줘. 서버 DB에는 내 PC에서 접속할 수 없으니 내 PC의 PostgreSQL로 개발하게 준비해 줘. 개인정보와 실제 업무 데이터는 코드에 넣지 마.
