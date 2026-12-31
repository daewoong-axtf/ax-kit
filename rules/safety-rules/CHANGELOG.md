# Changelog

## [5.3.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v5.2.0...safety-rules-v5.3.0) (2026-12-31)


### 새로 추가된 기능

* **safety-rules:** Java 버전을 올릴 때 Gradle도 함께 맞추는 JV-11을 더한다 ([#102](https://github.com/daewoong-axtf/ax-kit/issues/102)) ([9b4a22a](https://github.com/daewoong-axtf/ax-kit/commit/9b4a22af74ab98e26c868dfdd481e06ea6fd9e43))

## [5.2.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v5.1.0...safety-rules-v5.2.0) (2026-12-24)


### 새로 추가된 기능

* **safety-rules:** Spring Boot는 Procfile 없이 켜고, 앱허브 앱은 로그인 토큰을 직접 검증하지 않는다 ([#99](https://github.com/daewoong-axtf/ax-kit/issues/99)) ([8b6dd2c](https://github.com/daewoong-axtf/ax-kit/commit/8b6dd2c8619d02f23017fef6d3e8ddc5566ff46a))

## [5.1.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v5.0.0...safety-rules-v5.1.0) (2026-12-24)


### 새로 추가된 기능

* **safety-rules:** Spring Boot 앱의 Procfile 규칙을 JV-10에 더한다 ([#94](https://github.com/daewoong-axtf/ax-kit/issues/94)) ([4636a63](https://github.com/daewoong-axtf/ax-kit/commit/4636a632bd7372b671da47f74a3f0b37a21fd534))
* **safety-rules:** 새 프로젝트의 Java·Kotlin 요청을 허용하고 규칙을 건너뛰는 요청을 막는다 ([#95](https://github.com/daewoong-axtf/ax-kit/issues/95)) ([5950cb6](https://github.com/daewoong-axtf/ax-kit/commit/5950cb64b9d5ecd3eaf8c7808d09b4dd77334e4d))

## [5.0.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v4.0.0...safety-rules-v5.0.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **safety-rules:** MySQL·MongoDB를 PostgreSQL로 옮기는 조각을 더한다 ([#88](https://github.com/daewoong-axtf/ax-kit/issues/88))

### 새로 추가된 기능

* **safety-rules:** MySQL·MongoDB를 PostgreSQL로 옮기는 조각을 더한다 ([#88](https://github.com/daewoong-axtf/ax-kit/issues/88)) ([89fa9c2](https://github.com/daewoong-axtf/ax-kit/commit/89fa9c22caa2f66da2d3b1b98d8caf2a928f1505))

## [4.0.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v3.1.1...safety-rules-v4.0.0) (2026-12-17)


### ⚠ BREAKING CHANGES

* **safety-rules:** 조각 DATABASE.md를 더해 조각이 9개에서 10개가 된다. 조각을 이름으로 받는 쪽(AppHub)은 받는 목록에 DATABASE.md를 더해야 한다. 더하지 않으면 WORKFLOW.md가 가리키는 파일이 앱에 없게 된다.

### 새로 추가된 기능

* **safety-rules:** DB 조각 DATABASE.md와 파일 보여 주기·메모리·추적 파일 규칙을 더한다 ([af68a5e](https://github.com/daewoong-axtf/ax-kit/commit/af68a5e637262b45da9d86ee928e53e9dea89a91))

## [3.1.1](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v3.1.0...safety-rules-v3.1.1) (2026-12-17)


### 수정된 문제

* **safety-rules:** 앱허브에서 실패하는 DB 접속·Next.js 설정 파일·파일 저장 규칙을 바로잡는다 ([#83](https://github.com/daewoong-axtf/ax-kit/issues/83)) ([5efd874](https://github.com/daewoong-axtf/ax-kit/commit/5efd8748596b3a1c775a418c25a5c275717728b2))

## [3.1.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v3.0.3...safety-rules-v3.1.0) (2026-12-15)


### 새로 추가된 기능

* **safety-rules:** AX Desk 원문을 조각 설치 지시문으로 바꾼다 ([#77](https://github.com/daewoong-axtf/ax-kit/issues/77)) ([d3bbffb](https://github.com/daewoong-axtf/ax-kit/commit/d3bbffbcb8ca36f88f0c5765a00cd5de51bfe6c4))
* **safety-rules:** 설치를 마친 뒤 이미 만든 앱이면 지금 검사할지 묻는다 ([#80](https://github.com/daewoong-axtf/ax-kit/issues/80)) ([1675be6](https://github.com/daewoong-axtf/ax-kit/commit/1675be65c2780c309cd77dc50bdbc0aae540a187))

## [3.0.3](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v3.0.2...safety-rules-v3.0.3) (2026-12-14)


### 수정된 문제

* **safety-rules:** STACK-JV 예시의 @RequestMapping 말줄임표를 점 없는 경로로 바꾼다 ([#75](https://github.com/daewoong-axtf/ax-kit/issues/75)) ([dfecaf5](https://github.com/daewoong-axtf/ax-kit/commit/dfecaf5fc30f31400a84071e03b4e5dedf27dd6e))

## [3.0.2](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v3.0.1...safety-rules-v3.0.2) (2026-12-10)


### 수정된 문제

* **safety-rules:** 3.0.1 게시본 머리말 버전 바로잡기 ([#70](https://github.com/daewoong-axtf/ax-kit/issues/70)) ([7179e5d](https://github.com/daewoong-axtf/ax-kit/commit/7179e5d1ce2991dba738899c66f948558c2c5063))

## [3.0.1](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v3.0.0...safety-rules-v3.0.1) (2026-12-10)


### 수정된 문제

* **safety-rules:** 규칙 머리말의 진입 파일 안내에서 Cursor · Gemini CLI를 빼고 Grok Build · Antigravity로 바꿈 ([#64](https://github.com/daewoong-axtf/ax-kit/issues/64)) ([c312371](https://github.com/daewoong-axtf/ax-kit/commit/c312371757ac9cb3aede37c212f6ed969df19ff5))

## [3.0.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v2.2.0...safety-rules-v3.0.0) (2026-12-10)


### ⚠ BREAKING CHANGES

* **safety-rules:** WORKFLOW.md의 상황별 절을 AX-CHECK·REFACTOR·MIGRATE-SQLITE 조각으로 나눔 ([#61](https://github.com/daewoong-axtf/ax-kit/issues/61))

### 새로 추가된 기능

* **safety-rules:** WORKFLOW.md의 상황별 절을 AX-CHECK·REFACTOR·MIGRATE-SQLITE 조각으로 나눔 ([#61](https://github.com/daewoong-axtf/ax-kit/issues/61)) ([fab8551](https://github.com/daewoong-axtf/ax-kit/commit/fab8551509d60ac45a0d6a9a08b4e194a5d9fc80))
* **safety-rules:** 화면·백엔드를 나눈 앱(frontend/·backend/)의 폴더·실행 규칙 추가 ([#60](https://github.com/daewoong-axtf/ax-kit/issues/60)) ([27e23c0](https://github.com/daewoong-axtf/ax-kit/commit/27e23c00ff6dd689f807956bbdacae4010f57605))

## [2.2.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v2.1.0...safety-rules-v2.2.0) (2026-12-07)


### 새로 추가된 기능

* **safety-rules:** 규칙 문장을 AI 도구 중립으로 고침 ([#56](https://github.com/daewoong-axtf/ax-kit/issues/56)) ([d44f056](https://github.com/daewoong-axtf/ax-kit/commit/d44f056caa9e885b823272469fec762c19d708fc))


### 수정된 문제

* **safety-rules:** 앱허브 앱이면 소유 팀·유지보수 담당자를 묻지 않기 ([#53](https://github.com/daewoong-axtf/ax-kit/issues/53)) ([84736d0](https://github.com/daewoong-axtf/ax-kit/commit/84736d041a042815bb1d8bc37de8ff25d6165799))

## [2.1.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v2.0.0...safety-rules-v2.1.0) (2026-11-27)


### 새로 추가된 기능

* **safety-rules:** FastAPI 앱 시작 명령(Procfile) 규칙 PY-10 추가 ([#46](https://github.com/daewoong-axtf/ax-kit/issues/46)) ([665e375](https://github.com/daewoong-axtf/ax-kit/commit/665e37586b58e6d87f5c7dab5e88b70068954094))

## [2.0.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v1.3.0...safety-rules-v2.0.0) (2026-11-27)


### ⚠ BREAKING CHANGES

* 최소 안전 규칙에 17번 파일 저장 위치 추가, SQLite 금지 ([#44](https://github.com/daewoong-axtf/ax-kit/issues/44))

### 새로 추가된 기능

* 최소 안전 규칙에 17번 파일 저장 위치 추가, SQLite 금지 ([#44](https://github.com/daewoong-axtf/ax-kit/issues/44)) ([8797165](https://github.com/daewoong-axtf/ax-kit/commit/87971650478825e41a97e0cb1590c5a661d824b3))

## [1.3.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v1.2.0...safety-rules-v1.3.0) (2026-11-24)


### 새로 추가된 기능

* 운영 DB를 PostgreSQL 하나로 통일 ([#29](https://github.com/daewoong-axtf/ax-kit/issues/29)) ([dbdb6ab](https://github.com/daewoong-axtf/ax-kit/commit/dbdb6abfa3e3b50357e7677a5bc364721ed9cc3c))

## [1.2.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v1.1.0...safety-rules-v1.2.0) (2026-11-23)


### 새로 추가된 기능

* 최소 안전 규칙을 조각으로 나누고 커밋 규칙 추가 ([#23](https://github.com/daewoong-axtf/ax-kit/issues/23)) ([168a105](https://github.com/daewoong-axtf/ax-kit/commit/168a1053ff4c4aa92f87fef36f50ed11e093dbca))

## [1.1.0](https://github.com/daewoong-axtf/ax-kit/compare/safety-rules-v1.0.0...safety-rules-v1.1.0) (2026-11-19)


### 새로 추가된 기능

* 두 번 처리되면 안 되는 요청은 서버에서 한 번만 처리한다 (16번) ([#15](https://github.com/daewoong-axtf/ax-kit/issues/15)) ([ff60d9c](https://github.com/daewoong-axtf/ax-kit/commit/ff60d9cc4308a63b56fdd0d0751fd7d2518a317d))

## 변경 기록
