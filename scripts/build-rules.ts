// 최소 안전 규칙 조각(rules/safety-rules/parts/)을 합쳐 통합본(daewoong-coding-guide.md)을 만든다
//   조각이 정본이다. 통합본은 생성 파일이라 직접 고치지 않는다
//   버전은 version.txt에서 읽는다. 기준일은 버전이 그대로면 그대로 두고, 버전이 오르면 오늘(한국 시간)로 바꾼다
//   첫머리의 버전 · 기준일 줄에는 release-please 표지(RELEASE_MARKERS)를 단다. 릴리즈 PR을 만들 때 release-please가
//   그 줄의 버전 · 날짜를 새 값으로 바꾼다(release-please-config.json의 extra-files) — 릴리즈 PR만으로 통합본이 version.txt와 같아진다
//   표지는 저장소 사본에만 있고 Pages에 올릴 때 뗀다(stripReleaseMarkers, scripts/build-site.ts)
//   node scripts/build-rules.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const RULES_DIR = 'rules/safety-rules'
export const PARTS_DIR = `${RULES_DIR}/parts`
export const GUIDE_PATH = `${RULES_DIR}/daewoong-coding-guide.md`

/** 합치는 순서. 통합본 첫머리의 표도 여기서 만든다 */
export const PARTS = [
  { file: 'WORKFLOW.md', summary: '상황별 규칙 파일, 적용 대상과 기술 스택, 스택 판별, AX 검사 시점, 개발 순서, 규격화 원칙', scope: '항상' },
  { file: 'SECURITY.md', summary: '모든 웹앱의 보안·운영 규칙(1~17번)', scope: '항상' },
  { file: 'COMMIT.md', summary: '커밋 메시지, 커밋 단위, 커밋하지 않는 것', scope: '항상' },
  {
    file: 'STACK-TS.md',
    summary: '프론트엔드의 도구·구조·아키텍처·코드 스타일(TS-1~TS-10)',
    scope: '프론트엔드 코드(FastAPI + HTML, Spring Boot + Thymeleaf 구조 제외)',
  },
  {
    file: 'STACK-PY.md',
    summary: '백엔드의 도구·구조·아키텍처·코드 스타일(PY-1~PY-10)',
    scope: 'Python 백엔드 코드, FastAPI가 제공하는 HTML 화면',
  },
  {
    file: 'STACK-JV.md',
    summary: '백엔드의 도구·구조·아키텍처·코드 스타일(JV-1~JV-10)',
    scope: 'Java·Kotlin 백엔드 코드, Spring Boot가 제공하는 Thymeleaf 화면',
  },
  {
    file: 'AX-CHECK.md',
    summary: '채점 방법, 리포트 양식, 검사 후 안내, 마이그레이션 대화, 리팩토링, 핸드오프',
    scope: '검사·점검·규칙 마이그레이션 요청, 새 앱 첫 기능 완성·공유 전, 리포트가 없는 기존 앱',
  },
  {
    file: 'REFACTOR.md',
    summary: '규격화와 리팩토링, 테스트가 없는 프로젝트, 코드 악취와 대응 기법',
    scope: '리팩토링·구조 변경, 표준 밖 스택 옮기기, 테스트가 없는 앱',
  },
  {
    file: 'DATABASE.md',
    summary: '내 PC의 PostgreSQL, 연결(접속 정보, 연결 수, SSL), 테이블 구조 바꾸기, 데이터 넣기',
    scope: 'DB를 쓰는 기능을 만들거나 고칠 때',
  },
  {
    file: 'MIGRATE-SQLITE.md',
    summary: 'SQLite를 PostgreSQL로 옮기는 순서',
    scope: 'SQLite를 발견했을 때',
  },
  {
    file: 'MIGRATE-MYSQL.md',
    summary: 'MySQL·MariaDB를 PostgreSQL로 옮기는 순서',
    scope: 'MySQL·MariaDB를 발견했을 때',
  },
  {
    file: 'MIGRATE-MONGODB.md',
    summary: 'MongoDB를 PostgreSQL로 옮기는 순서',
    scope: 'MongoDB를 발견했을 때',
  },
] as const

/** release-please generic 업데이터 표지. 이 표지가 있는 줄의 버전(x.y.z) · 날짜(YYYY-MM-DD)를 릴리즈 PR이 바꾼다 */
export const RELEASE_MARKERS = { version: '<!-- x-release-please-version -->', date: '<!-- x-release-please-date -->' } as const

/** 게시본에서 release-please 표지를 뗀다. 받는 쪽이 보는 첫 줄은 `# 제목 (vX.Y.Z)` 그대로다 */
export function stripReleaseMarkers(text: string): string {
  return text.replaceAll(/ <!-- x-release-please-[a-z-]+ -->/g, '')
}

const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두']

/** 조각의 제목(첫 줄의 # 제목) */
export function partTitle(text: string, file: string): string {
  const m = text.match(/^# (.+)\n/)
  if (!m) throw new Error(`${file}: 첫 줄이 "# 제목"이 아니다`)
  return m[1]
}

/** 제목을 한 단계 내린다(# → ##). 코드 블록 안의 #은 건드리지 않는다 */
export function demote(text: string): string {
  let fenced = false
  return text
    .split('\n')
    .map((line) => {
      if (/^\s*```/.test(line)) fenced = !fenced
      return !fenced && /^#{1,5} /.test(line) ? `#${line}` : line
    })
    .join('\n')
}

export function buildGuide(parts: { file: string; text: string }[], version: string, date: string): string {
  const rows = parts.map(({ file, text }) => {
    const meta = PARTS.find((p) => p.file === file)
    if (!meta) throw new Error(`${file}: PARTS에 없는 조각이다`)
    return `| ${partTitle(text, file)} | \`${file}\` | ${meta.summary} | ${meta.scope} |`
  })
  const head = [
    `# AI로 만든 웹앱 최소 안전 규칙 (v${version}) ${RELEASE_MARKERS.version}`,
    '',
    '- 제공: AXTF',
    `- 기준일: ${date} ${RELEASE_MARKERS.date}`,
    '- 용도: 코딩 에이전트로 업무용 웹앱을 새로 만들거나 이미 만든 앱에 적용할 때 넣는 규칙 파일 원문. 앱 폴더 맨 위에 `daewoong-coding-guide.md` 이름 그대로 두고, 쓰는 AI 도구의 진입 파일(Claude Code `CLAUDE.md`, Codex·Grok Build·Antigravity `AGENTS.md`)에 "작업 전에 `daewoong-coding-guide.md`를 처음부터 끝까지 읽고 따른다"는 줄을 넣어 가리키게 한다. 이름을 바꿔 진입 파일로 쓰지 않는다. 도구가 진입 파일을 일정 크기에서 잘라 읽으면 뒤쪽 규칙이 빠진다.',
    '',
    `이 파일은 ${COUNT[parts.length] ?? parts.length} 부분으로 되어 있다. 규칙 문장에 조각 파일 이름(\`AX-CHECK.md\` 등)이 나오면 이 파일에서는 아래 표에서 그 이름의 부분을 읽는다.`,
    '',
    '| 부분 | 조각 파일 | 내용 | 적용 |',
    '| --- | --- | --- | --- |',
    ...rows,
  ].join('\n')
  return `${[head, ...parts.map(({ text }) => demote(text).trim())].join('\n\n')}\n`
}

/** 통합본 첫머리에 적힌 버전과 기준일 */
export function readStamp(guide: string): { version: string; date: string } | null {
  const version = guide.match(/^# .*\(v(\d+\.\d+\.\d+)\)(?: <!-- [^\n]* -->)?\n/)?.[1]
  const date = guide.match(/^- 기준일: (\d{4}-\d{2}-\d{2})(?: <!-- .* -->)?$/m)?.[1]
  return version && date ? { version, date } : null
}

export function kstToday(now = new Date()): string {
  return new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10)
}

export function readParts(root = ROOT): { file: string; text: string }[] {
  return PARTS.map(({ file }) => ({ file, text: readFileSync(join(root, PARTS_DIR, file), 'utf8') }))
}

export function readVersion(root = ROOT): string {
  return readFileSync(join(root, RULES_DIR, 'version.txt'), 'utf8').trim()
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = join(ROOT, GUIDE_PATH)
  const version = readVersion()
  const stamp = existsSync(out) ? readStamp(readFileSync(out, 'utf8')) : null
  const date = stamp?.version === version ? stamp.date : kstToday()
  const next = buildGuide(readParts(), version, date)
  const changed = !existsSync(out) || readFileSync(out, 'utf8') !== next
  if (changed) writeFileSync(out, next)
  console.log(`${GUIDE_PATH}: v${version} · ${date} ${changed ? '(다시 씀)' : '(그대로)'}`)
}
