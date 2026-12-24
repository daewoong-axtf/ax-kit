import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  GUIDE_PATH,
  PARTS,
  PARTS_DIR,
  RULES_DIR,
  RELEASE_MARKERS,
  buildGuide,
  demote,
  kstToday,
  partTitle,
  readParts,
  readStamp,
  readVersion,
  stripReleaseMarkers,
} from '../scripts/build-rules.ts'

const read = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const parts = readParts()
const guide = read(GUIDE_PATH)

test('통합본은 조각을 합친 결과와 같다 — 다르면 pnpm build:rules', () => {
  const stamp = readStamp(guide)
  assert.ok(stamp, '통합본 첫머리에 (vX.Y.Z)와 기준일이 없다')
  assert.equal(guide, buildGuide(parts, stamp.version, stamp.date), '조각을 고친 뒤 pnpm build:rules를 돌리지 않았다')
})

test('통합본의 버전은 version.txt와 같다 — 다르면 pnpm build:rules', () => {
  assert.equal(readStamp(guide)?.version, readVersion())
})

test('parts/의 파일과 합치는 목록(PARTS)이 같다', () => {
  const files = readdirSync(new URL(`../${PARTS_DIR}`, import.meta.url)).sort()
  assert.deepEqual(files, PARTS.map((p) => p.file).sort())
})

test('조각은 "# 제목"으로 시작하고 제목이 겹치지 않는다', () => {
  const titles = parts.map(({ file, text }) => partTitle(text, file))
  assert.equal(new Set(titles).size, titles.length)
})

test('조각은 통합본에서만 통하는 순서 번호나 버전 · 기준일을 적지 않는다', () => {
  for (const { file, text } of parts) {
    assert.doesNotMatch(text, /\d번 부분/, `${file}: "N번 부분"은 통합본에서만 통한다`)
    assert.doesNotMatch(text, /\(v\d+\.\d+\.\d+\)|기준일: \d{4}/, `${file}: 버전 · 기준일은 빌드가 찍는다`)
  }
})

test('조각에 적은 조각 파일 이름은 모두 실제 조각이다', () => {
  const known = new Set<string>(PARTS.map((p) => p.file))
  // 조각이 아닌 앱 저장소의 파일. GET-ME.md는 앱허브가 앱 저장소에 넣는다
  const outside = new Set(['README.md', 'CLAUDE.md', 'AGENTS.md', 'GET-ME.md'])
  for (const { file, text } of parts) {
    for (const [, name] of text.matchAll(/`([A-Z][A-Z0-9-]*\.md)`/g)) {
      if (!outside.has(name)) assert.ok(known.has(name), `${file}: 없는 조각 \`${name}\`을 가리킨다`)
    }
  }
})

test('상황별 조각은 작업 방식의 "상황별 규칙 파일" 표에 파일 이름으로 있고, 첫머리에 언제 읽는지와 함께 적용할 규칙을 적는다', () => {
  const workflow = parts.find((p) => p.file === 'WORKFLOW.md')!.text
  const table = workflow.slice(workflow.indexOf('## 상황별 규칙 파일'), workflow.indexOf('\n## ', workflow.indexOf('## 상황별 규칙 파일') + 1))
  assert.match(table, /처음부터 끝까지 읽고 그대로 따른다/)
  for (const { file, scope } of PARTS) {
    if (scope === '항상') continue
    assert.ok(table.includes(`\`${file}\``), `${file}: "상황별 규칙 파일" 표에 없다`)
  }
  for (const file of ['AX-CHECK.md', 'REFACTOR.md', 'DATABASE.md', 'MIGRATE-SQLITE.md', 'MIGRATE-MYSQL.md', 'MIGRATE-MONGODB.md']) {
    const text = parts.find((p) => p.file === file)!.text
    const head = text.slice(0, text.indexOf('\n## '))
    assert.match(head, /처음부터 끝까지 읽고 그대로 따른다/, `${file}: 첫머리에 언제 읽는지가 없다`)
    assert.match(head, /`WORKFLOW\.md`[\s\S]*`SECURITY\.md`[\s\S]*함께 적용한다/, `${file}: 첫머리에 함께 적용할 규칙이 없다`)
  }
})

test('제목을 한 단계 내리되 코드 블록 안의 #은 그대로 둔다', () => {
  assert.equal(demote('# 가\n\n## 나\n\n```txt\n# 리포트\n```\n\n   ```txt\n   ## 표\n   ```\n### 다'), '## 가\n\n### 나\n\n```txt\n# 리포트\n```\n\n   ```txt\n   ## 표\n   ```\n#### 다')
})

test('통합본 첫머리에 버전 · 기준일과 조각 표가 들어간다', () => {
  const out = buildGuide(parts, '9.8.7', '2026-12-31')
  assert.deepEqual(readStamp(out), { version: '9.8.7', date: '2026-12-31' })
  assert.match(out, /이 파일은 열두 부분으로 되어 있다\./)
  assert.match(out, /\| 리팩토링 절차 \| `REFACTOR\.md` \|/)
  for (const { file, text } of parts) assert.ok(out.includes(`| ${partTitle(text, file)} |`), file)
})

test('기준일은 한국 시간 날짜', () => {
  assert.equal(kstToday(new Date('2026-11-22T16:30:00Z')), '2026-11-23')
})

test('공통 규칙은 1번부터 17번까지 빠짐없이 있다', () => {
  const text = parts.find((p) => p.file === 'SECURITY.md')!.text
  const numbers = [...text.matchAll(/^## (\d+)\. /gm)].map((m) => Number(m[1]))
  assert.deepEqual(numbers, Array.from({ length: 17 }, (_, i) => i + 1))
})

/**
 * release-please generic 업데이터(extra-files의 type: generic)가 하는 일을 그대로 흉내 낸다
 * 표지가 있는 줄에서 처음 나오는 x.y.z를 새 버전으로, x-release-please-date 줄의 YYYY-MM-DD를 새 날짜로 바꾼다
 */
function releasePleaseGeneric(text: string, version: string, date: string): string {
  return text
    .split('\n')
    .map((line) => {
      const scope = line.match(/x-release-please-(major|minor|patch|version-date|version|date)/)?.[1]
      if (scope === 'version') return line.replace(/\d+\.\d+\.\d+(-[\w.]+)?(\+[-\w.]+)?/, version)
      if (scope === 'date') return line.replace(/\d{4}-\d{2}-\d{2}/, date)
      assert.equal(scope, undefined, `통합본에 쓰지 않는 release-please 표지: ${line}`)
      return line
    })
    .join('\n')
}

test('release-please가 릴리즈 PR에서 통합본의 버전 · 기준일을 바꾼다 — 릴리즈 PR만으로 통합본이 version.txt와 같아진다', () => {
  const config = JSON.parse(read('release-please-config.json'))
  const pkg = config.packages[RULES_DIR]
  assert.equal(pkg.component, 'safety-rules')
  assert.deepEqual(pkg['extra-files'], [{ type: 'generic', path: GUIDE_PATH.slice(RULES_DIR.length + 1) }])
  // 표지는 첫 줄(제목 · 버전)과 기준일 줄에만 있다
  const marked = guide.split('\n').flatMap((line, i) => (line.includes('x-release-please') ? [i] : []))
  assert.deepEqual(marked, [0, 3])
  assert.doesNotMatch(guide, /x-release-please-start/)
  // release-please가 바꾼 통합본은 새 버전 · 날짜로 다시 만든 통합본과 같다 → 릴리즈 PR에서 pnpm test · build:rules 차이가 없다
  assert.equal(releasePleaseGeneric(guide, '9.8.7', '2026-12-31'), buildGuide(parts, '9.8.7', '2026-12-31'))
})

test('조각에는 release-please 표지가 없다 — 조각은 버전 없이 그대로 게시된다', () => {
  for (const { file, text } of parts) assert.doesNotMatch(text, /x-release-please/, file)
})

test('게시본에서는 release-please 표지를 떼고, 첫 줄은 "# 제목 (vX.Y.Z)" 그대로다', () => {
  const out = stripReleaseMarkers(buildGuide(parts, '9.8.7', '2026-12-31'))
  assert.doesNotMatch(out, /x-release-please|<!--/)
  assert.equal(out.split('\n')[0], '# AI로 만든 웹앱 최소 안전 규칙 (v9.8.7)')
  assert.match(out, /^- 기준일: 2026-12-31$/m)
  assert.deepEqual(readStamp(out), { version: '9.8.7', date: '2026-12-31' }, '표지가 없는 옛 통합본도 읽는다')
  assert.ok(buildGuide(parts, '9.8.7', '2026-12-31').includes(RELEASE_MARKERS.version))
})

test('커밋 훅이 조각을 고친 커밋에 통합본을 함께 넣는다', () => {
  const hook = read('.husky/pre-commit')
  assert.match(hook, /rules\/safety-rules\/\(parts\//)
  assert.match(hook, /node scripts\/build-rules\.ts/)
  assert.match(hook, /git add rules\/safety-rules\/daewoong-coding-guide\.md/)
})

/**
 * AppHub는 규칙 파일 본문의 `@` 뒤 글자(공백 전까지)를 Claude Code 가져오기 경로(@경로)로 보고,
 * 그 경로가 저장소 밖 · 숨은 파일에 닿으면 파일을 통째로 받지 않는다(issue #74 — `@RequestMapping("/api/...")`로 3.0.0~3.0.2 탈락)
 * 같은 기준으로 막는다: `/`로 나눈 조각 중 점으로 시작하는 것(`...`, `..`, `.env`)이 있거나, `~` 또는 `/`로 시작하면 실패
 */
function unsafeImportPaths(text: string): { line: number; path: string }[] {
  const found: { line: number; path: string }[] = []
  text.split('\n').forEach((line, i) => {
    for (const [, path] of line.matchAll(/@(\S*)/g)) {
      // 예외: `@/` 경로 별칭 표기(STACK-TS.md "import는 `@/` 경로 별칭을 쓴다") — `@/` 바로 뒤가 백틱이거나 줄 끝이면
      // 가리키는 파일이 없는 별칭 이름일 뿐이고, AppHub 검사도 이 줄을 통과시킨다고 확인됐다(issue #74)
      if (/^\/(`|$)/.test(path)) continue
      if (path.startsWith('~') || path.startsWith('/') || path.split('/').some((seg) => seg.startsWith('.'))) {
        found.push({ line: i + 1, path })
      }
    }
  })
  return found
}

test('규칙 파일 본문의 @ 뒤 글자가 AppHub 가져오기 검사(숨은 파일 · 저장소 밖 경로)에 걸리지 않는다 — issue #74', () => {
  // 설치 지시문(setup-prompt.md)도 같은 기준이다 — AX Desk에서 복사해 AI에게 붙여 넣는 글이고 진입 파일에 옮겨 적는 줄이 들어 있다
  const setup = `${RULES_DIR}/setup-prompt.md`
  const files = [
    ...parts.map(({ file, text }) => ({ file: `${PARTS_DIR}/${file}`, text })),
    { file: GUIDE_PATH, text: guide },
    { file: setup, text: read(setup) },
  ]
  const bad = files.flatMap(({ file, text }) => unsafeImportPaths(text).map(({ line, path }) => `${file}:${line} @${path}`))
  assert.deepEqual(bad, [], `@ 뒤에 점으로 시작하는 조각이나 ~ · /로 시작하는 경로가 있다. 점 없는 구체 예시로 바꾼다:\n${bad.join('\n')}`)
})

test('@ 경로 검사는 말줄임표 · 상위 폴더 · 숨은 파일 · ~ · 절대경로를 잡고, 어노테이션과 `@/` 별칭 표기는 통과시킨다', () => {
  const paths = (s: string) => unsafeImportPaths(s).map((f) => f.path)
  assert.deepEqual(paths('(`@RequestMapping("/api/...")`)'), ['RequestMapping("/api/...")`)'])
  assert.deepEqual(paths('@../x @docs/.env @~/a @/etc/passwd'), ['../x', 'docs/.env', '~/a', '/etc/passwd'])
  assert.deepEqual(paths('`@RequestMapping("/api/users")` @Transactional @Valid `@/` 경로 별칭 @/'), [])
})
