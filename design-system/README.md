![Daewoong Design System: 여러 서비스의 화면을 같은 컴포넌트로 만들어요](../.github/hero.png)

# Daewoong Design System

대웅 서비스들이 공통으로 쓰는 디자인 시스템이다. 패키지로 배포하지 않는다 — 각 서비스는 아래 전달물을 보고
**자기 언어·프레임워크로 구현**하거나, React라면 Storybook의 소스를 복사해 쓴다.

[카탈로그](https://daewoong-axtf.github.io/ax-kit/design/catalog.html) · [AI로 설치하기](#ai로-설치하기) · [직접 설치하기](#직접-설치하기) · [AI용 문서](design/llms.txt)

## 카탈로그

토큰과 컴포넌트를 한 페이지에서 보는 [온라인 카탈로그](https://daewoong-axtf.github.io/ax-kit/design/catalog.html)다. 원본은 [`design/catalog.html`](design/catalog.html)이다. 영어판 [`design/catalog.en.html`](design/catalog.en.html)은 `design/catalog.en.json` 번역표로 생성된다(`pnpm build:catalog`).

## AI로 설치하기

프롬프트를 AI에게 주면 프로젝트 환경을 확인해 디자인 시스템을 연결하고 프로젝트 규칙까지 저장한다. GitHub 계정은 필요 없다. AI 없이 적용하려면 [직접 설치하기](#직접-설치하기)를 따른다.

| 프로젝트 | 적용 방식 |
| --- | --- |
| React · Next.js | Tailwind와 shadcn을 쓴다. 없으면 설치하고, 다른 UI 라이브러리를 이미 쓰면 먼저 묻는다 |
| 그 밖의 프론트엔드 (Vue, Svelte 등) | CSS를 연결하고 `dw-*` 클래스를 쓴다. Tailwind를 권장한다 |
| 서버 템플릿 웹 (Java Thymeleaf·JSP, Python Django·Flask 등) | CSS와 `components.js`를 연결하고 `dw-*` 클래스를 쓴다 |
| 웹이 아닌 환경 (Android, iOS, Flutter 등) | `tokens.json`의 값을 가져다 쓰고 컴포넌트는 각 플랫폼에서 구현한다 |

### 설치

1. 아래 **설정 프롬프트 펼치기**를 눌러 프롬프트를 복사한다.
2. 적용할 프로젝트를 Claude Code, Codex, Grok Build, Antigravity 같은 AI 도구로 연다.
3. 프롬프트를 붙여 넣는다. AI가 프로젝트 환경을 확인해 맞는 방법으로 연결한다.

프롬프트 하나로 디자인 시스템 연결, 화면 점검 스킬 두 개(`web-design-guidelines`, `ux-heuristics`) 설치, AI 규칙 등록까지 한다. 이후 화면을 만들거나 고치면 AI가 두 스킬로 점검한다([점검 스킬](design/README.md#점검-스킬)). 스킬 설치에는 Node.js(`npx`)가 필요하다.

AI 도구에는 프로젝트 파일을 고칠 권한과 저장소를 받을 수 있는 네트워크가 필요하다. AI가 프로젝트 파일을 수정하므로 운영 중인 프로젝트는 새 브랜치에서 진행한다.

<!--AI_PROMPT-->
<details>
<summary>설정 프롬프트 펼치기</summary>

```text
이 프로젝트의 기본 디자인 시스템으로 Daewoong Design System을 설정해줘. 파일 가져오기, 프로젝트 연결, 화면 점검 스킬 두 개(`web-design-guidelines`, `ux-heuristics`) 설치, AI 프로젝트 규칙 등록까지 끝내서 이후에는 "디자인 시스템 써"라고만 요청해도 쓸 수 있게 해줘.

저장소: https://github.com/daewoong-axtf/ax-kit
가져올 위치(ref): design-system-v1.6.0

1. 먼저 프로젝트의 언어, 프레임워크, 스타일 방식, 패키지 관리자, 기존 AI 지침 파일, 수정 중인 파일을 확인해줘. 프로젝트 안에 `docs/design-system.md`가 이미 있으면 다시 가져오지 말고 거기 적힌 버전을 재사용해줘.

2. 저장소를 임시 폴더로 받아줘.
   git clone --depth 1 --branch design-system-v1.6.0 https://github.com/daewoong-axtf/ax-kit.git <임시 폴더>
   받은 뒤 `git rev-parse HEAD`로 커밋 값을 적어 둬. 저장소를 받지 못하면 내용을 추측하거나 설치했다고 말하지 말고, 받지 못한 이유를 사용자에게 알려줘.

3. 받은 저장소의 `design-system/design/`을 이하 `design/`이라 부른다. 폴더를 나누기 전 태그(v1.2.0까지)는 저장소 맨 위에 `design/`이 있으니 그것을 쓴다. `design/README.md`, `design/llms.txt`, `design/design.md` 14장을 읽어줘. `design/` 전체는 참고 문서로 `docs/design-reference/`에 복사해줘. 이 폴더는 사용자에게 공개되는 경로에 두지 않는다. 그다음 아래에서 프로젝트에 맞는 경로 하나를 골라줘. 화면 실행에 쓰는 파일은 `fonts/`, `tokens.css`, `components.css`, `js/components.js`, `icons/`다.
   - 서버가 HTML을 만드는 웹(Django, Flask, Spring, Ktor 등): 실행 파일을 정적 파일 경로 아래 `design/`에 복사하고 `fonts/pretendard.css`, `tokens.css`, `components.css`, `js/components.js`를 공통 템플릿에 연결한다. 경로는 프레임워크의 정적 파일 방식을 따른다. 마크업은 `catalog.html`에서 복사한다.
   - React·Next.js: Tailwind CSS v4와 shadcn/ui를 쓴다. 없으면 각 공식 설치 방법으로 설치한다. 단, 이미 다른 UI 라이브러리(MUI, Chakra, Ant Design, styled-components 등)를 쓰고 있으면 설치하기 전에 사용자에게 물어보고, 쓰지 않기로 하면 아래 Vue·Svelte 경로를 따른다. 실행 파일 중 `fonts/`, `icons/`, `tokens.css`, `shadcn.css`를 소스 경로(예: `src/design/`)에 복사하고 14.1절의 순서로 전역 CSS에서 불러온다. 받은 저장소의 `design-system/src/lib/dw-locale.tsx`와 `design-system/src/lib/dw-messages.ts`를 프로젝트의 `src/lib/`에 복사한다. 컴포넌트는 지금 복사하지 않는다. 화면에 필요할 때 14.1절대로 `docs/design-system.md`에 적힌 ref로 저장소를 다시 받아 shadcn 원본 대신 `design-system/src/components/ui/<name>.tsx`를 `@/components/ui`에 복사한다. DDS에 없는 컴포넌트를 shadcn에서 새로 받았으면 14.1절대로 비활성의 `pointer-events-none`을 지우고 메뉴·선택 항목의 `cursor-default`를 `cursor-pointer`로 바꿔 커서가 보이게 한다.
   - Vue·Svelte 등 그 밖의 프론트엔드 프레임워크: 실행 파일 중 `js/components.js`를 뺀 나머지를 번들러가 처리하는 소스 경로(예: `src/design/`)에 복사하고 `fonts/pretendard.css`, `tokens.css`, `components.css`를 전역으로 불러온다. 동작은 그 프레임워크로 구현한다. Tailwind를 권장한다. 이미 쓰고 있으면 화면 배치에 그대로 쓰고, 없으면 설치할지 사용자에게 물어본다.
   - 웹이 아닌 환경(Flutter, Android, iOS, 데스크탑, PDF 등): 참고 문서만 두고, 14.3절대로 `tokens.json`을 그 플랫폼의 색·치수 정의로 옮긴다.

   웹이면 전역 스타일의 페이지 바탕을 `--dw-bg-layer-default`, 글자색을 `--dw-fg-neutral`, 글꼴을 `--dw-font-sans`로, 줄바꿈을 `word-break: keep-all`과 `overflow-wrap: break-word`로 지정해줘. 한글이 음절 중간이 아니라 단어 단위로 줄을 바꾼다. 디자인 시스템은 `body`를 스타일하지 않아서 이 지정이 없으면 다크 모드에서 바탕이 바뀌지 않는다.

4. 아래 원칙을 지켜줘.
   - React·Next.js의 Tailwind·shadcn과 사용자가 승인한 Tailwind 말고는 디자인 시스템을 적용하려고 라이브러리를 새로 설치하지 않는다. 단, 복사한 DDS 컴포넌트 파일이 불러오는 패키지는 설치해도 된다. shadcn으로 컴포넌트를 받을 때 함께 설치되던 패키지다. 프레임워크를 바꾸거나 주요 의존성을 올리지 않는다.
   - 프로젝트에 같은 경로의 다른 파일이 있으면 덮어쓰지 말고 다른 경로를 쓰거나 사용자에게 물어본다. 관련 없는 파일과 CSS는 유지한다.
   - 화면은 반응형이 기본이다. `375 · 768 · 1024px`에서 깨지지 않게 만든다.
   - 색·간격·모서리·글자는 토큰으로 부른다. 라이트·다크 모드를 모두 유지하고, 기본은 시스템 설정을 따른다.
   - 있는 컴포넌트를 다시 만들지 않는다. React·Next.js는 저장소에서 받아 쓴다. 없는 컴포넌트는 토큰으로 프로젝트에서 만든다. 키보드 포커스와 접근성을 유지한다.
   - 기존 화면은 이번 설정에서 다시 디자인하지 않는다. 연결 확인에 필요한 만큼만 바꾸고, 나머지는 사용자가 요청할 때 적용한다.
   - 복사한 문서에 나오는 `pnpm build:*` 명령은 디자인 시스템 저장소 전용이다. 프로젝트에 추가하지 않는다.

5. 화면 점검에 쓰는 스킬 두 개를 프로젝트에 설치해줘. 프로젝트 맨 위 폴더에서 아래 두 명령을 실행한다. 스킬은 `.agents/skills/`에 들어가고 `skills-lock.json`에 출처와 커밋 값이 기록된다. `package.json`과 의존성은 바뀌지 않는다.
   npx --yes skills add vercel-labs/agent-skills --skill web-design-guidelines -y
   npx --yes skills add wondelai/skills --skill ux-heuristics -y
   - `web-design-guidelines`: UI 코드를 Web Interface Guidelines에 비춰 점검한다. 점검할 때마다 규칙 원문을 인터넷에서 받아 온다.
   - `ux-heuristics`: 화면과 흐름의 사용성을 Nielsen 휴리스틱·Krug 원칙으로 점검한다.

   같은 이름의 스킬이 프로젝트나 사용자 계정에 이미 있으면 다시 설치하지 않는다. 설치한 뒤 두 스킬의 `SKILL.md`가 있는지 확인해줘. 설치하지 못했으면 설치했다고 말하지 말고 이유를 사용자에게 알린 뒤 나머지 단계를 계속해줘. 새로 생긴 `.agents/`, `skills-lock.json`과 AI별 스킬 폴더(예: `.claude/skills/`)는 팀이 같이 쓰도록 저장소에 포함한다.

6. 이 AI가 실제로 읽는 프로젝트 규칙 파일 하나에 아래 규칙을 병합해줘. 기존 내용은 유지하고, 이미 있는 규칙 파일을 이 AI가 읽지 못할 때만 이 AI가 읽는 파일 하나를 추가해 기존 파일을 참조하게 해줘.
   "사용자가 '디자인 시스템 써', 'Daewoong Design System 써', 'use the design system'이라고 하면 Daewoong Design System을 적용한다. docs/design-system.md를 읽고, docs/design-reference/README.md부터 따른다. 설치된 토큰과 컴포넌트를 재사용하고 프레임워크를 유지한다. 디자인 시스템을 자동으로 업데이트하지 않고 프로젝트의 수정 내용을 덮어쓰지 않는다.
   디자인 시스템으로 화면을 만들거나 고쳤으면 끝났다고 보고하기 전에 web-design-guidelines 스킬과 ux-heuristics 스킬로 바뀐 화면을 점검한다. 두 스킬 모두 필수다. 스킬을 바로 부를 수 없는 AI는 .agents/skills/<스킬 이름>/SKILL.md를 읽고 그대로 따른다. 지적 사항은 고치고, 고친 것과 남긴 것을 보고에 적는다. 지적이 디자인 시스템(tokens.json, 컴포넌트 명세, design.md, guides)과 어긋나면 디자인 시스템을 따르고 어긋난 항목을 보고에 적는다. 점검하지 못했으면 점검했다고 말하지 않고 이유를 적는다."

7. `docs/design-system.md`에 저장소 주소, ref, 커밋 값, 고른 경로, 실행 파일을 복사한 위치, 연결한 파일, 설치한 점검 스킬과 설치 위치를 기록해줘. React·Next.js면 컴포넌트는 이 ref로 저장소를 받아 `design-system/src/components/ui/<name>.tsx`를 `@/components/ui`에 복사한다는 것도 적어줘.

8. 프로젝트에서 쓸 수 있는 타입·빌드·테스트 검사를 실행하고, 화면이 있으면 라이트·다크 모드에서 확인해줘. 이번 설정에서 바꾼 화면이 있으면 그 부분만 두 스킬로 점검해줘. 임시 폴더는 지워줘. 컴포넌트가 필요해지면 7번에 적은 ref로 다시 받는다. 끝나면 고른 경로, 바꾼 파일, 스킬 설치 결과, 규칙을 저장한 위치, 검증 결과, 남은 제한을 알려줘. 검증이 실패했으면 완료했다고 말하지 마.

접근 권한, 호환성, 기존 내용 삭제처럼 사용자가 정해야 하는 일만 질문해줘.
```

</details>
<!--/AI_PROMPT-->

### 설치한 뒤

프로젝트 규칙이 저장된다. 이후에는 하고 싶은 일 앞에 "디자인 시스템 써서"를 붙인다. 화면에 들어갈 것을 함께 말할수록 결과가 정확하다.

```text
디자인 시스템 써서 로그인 화면 만들어줘. 사번이랑 비밀번호를 받고, 틀리면 칸 아래에 오류를 보여줘
디자인 시스템 써서 신청 내역 목록 만들어줘. 상태로 거르는 필터, 검색, 페이지 이동을 넣어줘
디자인 시스템 써서 출장 신청 폼 만들어줘. 날짜는 달력으로 고르고, 필수 칸은 표시해줘
디자인 시스템 써서 삭제 버튼을 누르면 정말 지울지 묻는 확인 창을 띄워줘
디자인 시스템 써서 목록이 비었을 때 안내와, 불러오는 동안 보일 자리 표시를 넣어줘
이 화면을 디자인 시스템에 맞게 고쳐줘. 동작은 그대로 두고 색, 여백, 버튼만 바꿔줘
디자인 시스템 기준으로 이 화면 점검해줘. 어두운 화면, 휴대폰 너비, 키보드 조작까지 봐줘
```

새 버전으로 올릴 때는 [버전](#버전)을 본다.

### AI용 문서

- [문서 목록](design/llms.txt) — AI가 읽을 문서의 색인
- [전체 문서](design/llms-full.txt) — 정본 문서를 한 파일로 합친 판
- [설정 프롬프트 원본](design/ai/setup-prompt.md)
- [업데이트 절차 원본](design/ai/update-prompt.md) — 설치한 프로젝트를 새 버전으로 올리는 절차. `dds` 스킬의 업데이트(`/dds:update`)가 받은 버전에서 읽는다

### 버전

설치한 저장소·ref·커밋은 프로젝트의 `docs/design-system.md`에 남는다. 이미 설치한 프로젝트는 자동으로 바뀌지 않는다. [자동 반영](#릴리즈와-자동-반영)에 등록한 저장소만 새 릴리즈가 PR로 온다.

새 버전으로 올리려면 [`dds` 플러그인](../plugins/README.md)을 설치하고 프로젝트에서 아래 중 하나를 입력한다. **1.5.0 다음 design-system 릴리즈부터 쓸 수 있다.** 버전을 말하지 않으면 최신 릴리즈로 올린다.

```text
/dds:update
디자인 시스템 새 버전으로 올려줘
```

`/dds:update`는 Claude Code의 이름이다. Codex · Grok Build · Antigravity 등은 프로젝트 맨 위 폴더에서 `npx skills add daewoong-axtf/ax-kit --skill dds`로 스킬을 넣고 `/dds update` 또는 같은 문장을 입력한다. 스킬은 올릴 버전을 받아 그 버전의 [업데이트 절차](design/ai/update-prompt.md)를 그대로 따른다. 지금 버전 · 프로젝트 · 새 버전 세 쪽을 비교해 프로젝트에서 고치지 않은 파일은 묻지 않고 바꾸고, 프로젝트에서 고친 파일을 새 버전도 바꿨을 때만 한 번에 묻는다. [업데이트 기록](https://daewoong-axtf.github.io/ax-kit/design/catalog.html#page-history-title)에서 주의할 변경을 골라 알리고 `docs/design-system.md`를 새 버전으로 고친다. 이 명령은 1.5.0 다음 design-system 릴리즈부터 동작한다. 업데이트 절차가 그 릴리즈에 처음 들어가기 때문이다. 그 전에는 스킬이 절차를 지어내지 않고, 최신 릴리즈에 절차가 없다고 알린 뒤 멈춘다.

## 직접 설치하기

AI 없이 파일을 복사해 연결한다. 패키지 설치는 필요 없다.

### 1. 받기

[릴리즈 목록](https://github.com/daewoong-axtf/ax-kit/releases)에서 `design-system-v`로 시작하는 가장 새 릴리즈의 `design.zip`을 받아 압축을 푼다. 이 저장소는 규칙 등 다른 폴더도 따로 릴리즈하므로 "Latest" 표시만 보고 받지 않는다. 받은 버전을 프로젝트에 적어 두면 나중에 비교하기 쉽다.

특정 버전을 저장소째 받으려면 태그를 지정한다. 받은 저장소의 `design-system/design/`이 `design.zip`의 `design/`과 같다. `v1.2.0`까지의 태그는 저장소 맨 위에 `design/`이 있다.

```bash
git clone --depth 1 --branch design-system-v<버전> https://github.com/daewoong-axtf/ax-kit.git
```

### 2. 복사하기

| 환경 | 복사할 파일 | 위치 |
| --- | --- | --- |
| 서버가 HTML을 만드는 웹 (Django, Flask, Spring 등) | `fonts/` `icons/` `tokens.css` `components.css` `js/components.js` | 정적 파일 경로 아래 `design/` |
| React · Next.js (Tailwind·shadcn) | `fonts/` `icons/` `tokens.css` `shadcn.css` | 소스 경로 아래 `design/` (예: `src/design/`) |
| React · Next.js 컴포넌트 | 저장소의 `design-system/src/components/ui/<name>.tsx`, `src/lib/dw-locale.tsx`, `src/lib/dw-messages.ts` (`calendar`·`date-picker`는 `src/lib/dw-date.ts`도) | 프로젝트의 `src/components/ui/`·`src/lib/`. `design.zip`에는 없으므로 1번의 `git clone`으로 받는다 |
| 그 밖의 프론트엔드 (Vue, Svelte 등) | `fonts/` `icons/` `tokens.css` `components.css` | 소스 경로 아래 `design/` (예: `src/design/`) |
| 웹이 아닌 환경 (Flutter, Android, iOS 등) | `tokens.json` | [14.3절](design/design.md#14-환경별-적용)대로 플랫폼 값으로 옮긴다 |

명세와 가이드를 함께 두려면 `design/` 전체를 공개되지 않는 경로(예: `docs/design-reference/`)에 복사한다.

### 3. 연결하기

서버 템플릿 웹은 공통 템플릿의 `<head>`에 넣는다.

```html
<link rel="stylesheet" href="/design/fonts/pretendard.css">
<link rel="stylesheet" href="/design/tokens.css">
<link rel="stylesheet" href="/design/components.css">
<script src="/design/js/components.js" defer></script>
```

Vue·Svelte 등 그 밖의 프론트엔드 프레임워크는 전역 CSS에서 불러온다. 동작은 그 프레임워크로 구현한다.

```css
@import "./design/fonts/pretendard.css";
@import "./design/tokens.css";
@import "./design/components.css";
```

React·Next.js는 Tailwind와 shadcn을 설치한 뒤 [14.1절](design/design.md#14-환경별-적용)의 불러오는 순서를 따른다.

### 4. 페이지 바탕 지정하기

디자인 시스템은 `body`를 스타일하지 않는다. 지정하지 않으면 다크 모드에서 바탕이 바뀌지 않는다.

```css
body {
  background: var(--dw-bg-layer-default);
  color: var(--dw-fg-neutral);
  font-family: var(--dw-font-sans);
}
```

### 5. 확인하기

버튼을 하나 넣어 모양을 확인하고, 시스템 설정을 바꿔 라이트·다크를 모두 본다.

```html
<button class="dw-button dw-button--brand-solid dw-button--medium" type="button">저장</button>
```

다른 컴포넌트의 마크업은 [`design/catalog.html`](design/catalog.html)에서 복사한다. `pnpm build:*` 명령은 이 저장소 전용이라 프로젝트에 추가하지 않는다.

## 전달물

| 전달물 | 대상 | 내용 |
| --- | --- | --- |
| Figma 링크 | 디자이너·기획자 | 컴포넌트·토큰 라이브러리 _(준비 중)_ |
| [카탈로그](https://daewoong-axtf.github.io/ax-kit/design/catalog.html) | 모두 | 토큰과 컴포넌트를 한 페이지에서 보는 HTML. 언어와 무관하게 마크업을 복사해 쓴다 |
| Storybook 링크 | React 개발자 | 동작하는 React 컴포넌트 모음 _(준비 중)_ |
| [`design/`](design/) | 개발자·AI 에이전트 | 언어 무관 정본 — 토큰, 컴포넌트 명세, 순수 HTML/CSS 레퍼런스, 가이드 |
| [`design/ai/setup-prompt.md`](design/ai/setup-prompt.md) · [`design/ai/update-prompt.md`](design/ai/update-prompt.md) · [`design/llms.txt`](design/llms.txt) | 현업·AI 에이전트 | 복사해서 쓰는 설정 프롬프트, 새 버전으로 올리는 절차, AI용 문서 |

프로젝트에 붙이는 방법(React·Next.js는 Tailwind·shadcn + `tokens.css` + `shadcn.css`, 그 밖의 웹은 `tokens.css` + `components.css`, 웹이 아닌 곳은 `tokens.json`)은 [`design/design.md` 14장](design/design.md#14-환경별-적용)에 있다.

## 정본 우선순위

`design/tokens.json` > `design/components/<name>.md` > `design/catalog.html`

`tokens.css`는 `tokens.json`에서 생성된다(`pnpm build:tokens`). 충돌하면 `tokens.json`이 이긴다.

컴포넌트 문구(한국어·영어)의 정본은 `design/messages.json`이다.

## 개발

```bash
pnpm build:tokens   # tokens.json → tokens.css
pnpm build:icons    # lucide-react → design/icons/ (*.svg · sprite.svg · icons.json)
pnpm build:messages # messages.json → src/lib/dw-messages.ts · components.ts의 MESSAGES 구역 (--check: 최신인지만 확인)
pnpm build:catalog  # 카탈로그 아이콘·메뉴·프롬프트 · components.js · catalog.en.html (--check · --missing [절 id…])
pnpm build:llms     # AI용 문서 → design/llms.txt · llms-full.txt, README 프롬프트
pnpm build          # 위 다섯 개를 순서대로 (tokens → icons → messages → catalog → llms)
pnpm test               # 토큰·문구·카탈로그 번역·가드 테스트
pnpm typecheck
```

## 다른 서비스에서 받아 쓰기

설정 프롬프트(설치 안내 원문)은 GitHub Pages에 정적 파일로 올라가 있어 인증 없이 `GET` 요청으로 받는다. 다른 도메인의 브라우저에서도 받을 수 있다(`Access-Control-Allow-Origin: *`).

| 무엇 | 주소 | 응답 |
| --- | --- | --- |
| 최신 원문 | `https://daewoong-axtf.github.io/ax-kit/guides/design-system/latest.md` | `text/markdown` |
| 버전별 원문 | `https://daewoong-axtf.github.io/ax-kit/guides/design-system/<버전>.md` | `text/markdown` |
| 버전 · 기준일 | `https://daewoong-axtf.github.io/ax-kit/guides/index.json` | `application/json` — `guides["design-system"]`의 `latest`, `versions[].updatedAt` · `path` |

```bash
curl https://daewoong-axtf.github.io/ax-kit/guides/index.json
curl https://daewoong-axtf.github.io/ax-kit/guides/design-system/latest.md
```

- 릴리즈 뒤 Pages 게시에 1~2분, 응답 캐시(`Cache-Control: max-age=600`)로 최대 10분이 더 걸린다.
- 버전과 원문을 정확히 맞춰 보이려면 `index.json`을 먼저 받고 그 안의 `path`로 원문을 받는다. `latest.md`를 따로 받으면 릴리즈 직후 잠깐 버전이 어긋날 수 있다.
- 서버에서 받아 캐시하고, 받지 못하면 저장해 둔 사본을 보이는 것을 권한다. AX Desk가 이렇게 한다(5분 캐시).

요청 · 응답 형식과 호출 예시는 [API.md](API.md).

## 릴리즈와 자동 반영

이 폴더는 `ax-kit` 저장소 안에서 따로 버전을 매긴다. 태그는 `design-system-vX.Y.Z`다. 폴더를 나누기 전의 릴리즈는 `v1.0.0`~`v1.2.0`이다.

```
main 머지 → release-please가 릴리즈 PR을 만들거나 갱신 (버전 · CHANGELOG · 업데이트 기록 · 설치 ref)
릴리즈 PR 머지 → design-system-vX.Y.Z 태그 · GitHub Release(design.zip)
              → GitHub App이 받는 저장소에 repository_dispatch(design-system-released, tag)
              → Pages에 카탈로그 · 설정 프롬프트 게시물(guides/design-system/<버전>.md) 다시 올림
```

`design-system/` 아래를 바꾼 `feat:`은 마이너, `fix:`·`perf:`는 패치를 올리고 `docs:`·`chore:`·`ci:`·`refactor:`는 릴리즈하지 않는다. 한 PR에서 다른 폴더(`rules/` 등)도 함께 고치면 그 폴더의 버전도 오른다.

| 항목 | 내용 |
| --- | --- |
| 받는 저장소 | `daewoong-axtf/ax-desk-fe` — `.github/workflows/design-system-sync.yml`. 토큰 · 실행 파일을 PR로 받는다 |
| AX Desk 가이드 화면 | Pages의 `guides/index.json`을 읽어 최신 설정 프롬프트를 보인다. AX Desk를 다시 배포하지 않는다 |
| 알리는 계정 | 조직 GitHub App `daewoong-design-system-sync`. 권한은 Contents 쓰기 하나이고 받는 저장소에만 설치한다 |
| 이 저장소 설정 | 변수 `DOWNSTREAM_APP_ID`, 시크릿 `DOWNSTREAM_APP_PRIVATE_KEY`(App 개인 키). 없으면 경고만 남기고 넘어간다 |
| 놓쳤을 때 | 받는 저장소가 하루 한 번 최신 릴리즈를 직접 확인한다 |

받는 저장소를 늘리려면 App을 그 저장소에도 설치하고, `release.yml`의 `DOWNSTREAM`에 추가한다. 받는 쪽 워크플로는 ax-desk-fe의 것을 참고한다. 개인 키를 바꿀 때는 App 설정의 Credentials에서 새 키를 만들어 시크릿을 갈고 예전 키를 지운다.

## 라이선스

공개 저장소이며 대웅 서비스를 만드는 데 쓴다. 대웅 로고와 CI는 대웅의 자산이라 다른 용도로 쓸 수 없다.

아이콘은 Lucide(ISC) — [design/icons/LICENSE.md](design/icons/LICENSE.md). 글꼴은 Pretendard(OFL) — [design/fonts/OFL.txt](design/fonts/OFL.txt).

## Storybook

```bash
pnpm storybook          # http://localhost:6006
pnpm test:storybook     # 스토리 play 테스트 + a11y (Chromium)
pnpm shadcn add <name>  # shadcn 원본 컴포넌트 추가 (사내 프록시면 NODE_OPTIONS=--use-system-ca)
```

`src/components/ui/`는 shadcn 원본에 컨트롤 높이·커서·문구 훅(`useDwMessages`)을 더한 DDS 자체 파일이다. 프로젝트는 `npx shadcn add`가 아니라 이 파일을 `src/lib/dw-locale.tsx`·`src/lib/dw-messages.ts`와 함께 복사한다(`calendar`·`date-picker`는 `src/lib/dw-date.ts`와 `date-fns`도 필요하다. [design.md 14.1](design/design.md#141-react--nextjs--tailwind--shadcn)). 색·모서리·그림자는 `src/styles/globals.css`에서 shadcn 변수를 `design/tokens.css`의 `--dw-*` 토큰에 연결해 바꾼다 — 컴포넌트 소스를 고치지 않는다. 정본은 여전히 `design/`이다.

컴포넌트 문구는 `src/lib/dw-locale.tsx`의 `DwLocaleProvider`로 바꾼다. Provider가 없으면 한국어다. Storybook은 툴바의 언어(한국어·English)를 고르면 Provider로 감싸 그린다.
