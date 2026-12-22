import assert from 'node:assert/strict'
import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  GUIDE_FILE_NAME,
  SAFETY_SETUP_PATH,
  buildIndex,
  fillPrompt,
  kstDate,
  latestCopies,
  listParts,
  parseTag,
  readSource,
  readSourceIfAny,
  renderSafetyRules,
  sourcePath,
} from '../scripts/build-site.ts'
import { PARTS, stripReleaseMarkers } from '../scripts/build-rules.ts'

const read = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
/** 작업 트리를 그 태그의 내용으로 보고 읽는다 — 다음 릴리즈 태그가 만들 게시물을 미리 본다 */
const readWorkingTree = (p: string): string | null => {
  try {
    return read(p)
  } catch {
    return null
  }
}

test('옛 태그는 디자인 시스템, 접두사 태그는 그 문서', () => {
  assert.deepEqual(parseTag('v1.2.0'), { slug: 'design-system', version: '1.2.0' })
  assert.deepEqual(parseTag('design-system-v1.3.0'), { slug: 'design-system', version: '1.3.0' })
  assert.deepEqual(parseTag('safety-rules-v1.0.0'), { slug: 'safety-rules', version: '1.0.0' })
  assert.equal(parseTag('v1.2'), null)
  assert.equal(parseTag('skills-v1.0.0'), null)
  assert.equal(parseTag('write-prd-v1.0.0'), null)
  assert.equal(parseTag('ax-mail-inquiry-log-v1.0.0'), null)
})

test('원문 위치는 태그 형식을 따른다', () => {
  assert.equal(sourcePath('design-system', 'v1.2.0'), 'design/ai/setup-prompt.md')
  assert.equal(sourcePath('design-system', 'design-system-v1.3.0'), 'design-system/design/ai/setup-prompt.md')
  assert.equal(sourcePath('safety-rules', 'safety-rules-v1.0.0'), 'rules/safety-rules/daewoong-coding-guide.md')
})

test('설정 프롬프트에 저장소와 ref를 채운다', () => {
  assert.equal(
    fillPrompt('저장소: {{REPOSITORY}} / {{REF}}', 'v1.2.0'),
    '저장소: https://github.com/daewoong-axtf/ax-kit / v1.2.0',
  )
  assert.throws(() => fillPrompt('{{REPO}}', 'v1.2.0'), /v1\.2\.0.*자리표시자/)
})

test('버전은 semver 내림차순, latest는 가장 높은 버전', () => {
  const idx = buildIndex([
    { slug: 'design-system', version: '1.9.0', updatedAt: '2026-11-01' },
    { slug: 'design-system', version: '1.10.0', updatedAt: '2026-11-20' },
    { slug: 'safety-rules', version: '1.0.0', updatedAt: '2026-11-05' },
  ])
  assert.equal(idx.guides['design-system'].latest, '1.10.0')
  assert.deepEqual(
    idx.guides['design-system'].versions.map((v) => v.version),
    ['1.10.0', '1.9.0'],
  )
  assert.equal(idx.guides['design-system'].versions[0].path, 'guides/design-system/1.10.0.md')
  assert.equal(idx.guides['design-system'].fileName, 'daewoong-design-system.md')
  // 최신이 설치 지시문 전 버전이면 받는 파일은 통합본 이름 그대로
  assert.equal(idx.guides['safety-rules'].fileName, 'daewoong-coding-guide.md')
})

test('기준일은 한국 시간 날짜', () => {
  assert.equal(kstDate('2026-11-04T16:30:00Z'), '2026-11-05')
  assert.equal(kstDate('2026-11-05T09:00:00+09:00'), '2026-11-05')
})

test('태그에 원문이 없으면 태그 이름을 넣어 실패한다', () => {
  assert.throws(() => readSource('safety-rules-v1.0.0', 'nope.md'), /safety-rules-v1\.0\.0/)
})

test('가이드마다 최신 버전을 latest.md로도 낸다 — README 링크가 버전과 상관없이 최신 릴리즈 버전을 가리킨다', () => {
  const index = buildIndex([
    { slug: 'design-system', version: '1.2.0', updatedAt: '2026-11-12' },
    { slug: 'design-system', version: '1.3.0', updatedAt: '2026-11-18' },
    { slug: 'safety-rules', version: '1.0.0', updatedAt: '2026-11-05' },
  ])
  assert.deepEqual(latestCopies(index), [
    { from: 'guides/design-system/1.3.0.md', to: 'guides/design-system/latest.md' },
    { from: 'guides/safety-rules/1.0.0.md', to: 'guides/safety-rules/latest.md' },
  ])
})

test('조각이 있는 버전은 files에 조각 경로를 싣고 latest/ 폴더도 낸다', () => {
  const index = buildIndex([
    { slug: 'safety-rules', version: '1.1.0', updatedAt: '2026-11-19', files: [] },
    { slug: 'safety-rules', version: '1.2.0', updatedAt: '2026-11-30', files: ['COMMIT.md', 'SECURITY.md'] },
  ])
  const [v120, v110] = index.guides['safety-rules'].versions
  assert.deepEqual(v120.files, [
    { name: 'COMMIT.md', path: 'guides/safety-rules/1.2.0/COMMIT.md' },
    { name: 'SECURITY.md', path: 'guides/safety-rules/1.2.0/SECURITY.md' },
  ])
  assert.equal(v120.path, 'guides/safety-rules/1.2.0.md')
  assert.ok(!('files' in v110), '조각으로 나누기 전의 버전에는 files가 없다')
  assert.deepEqual(latestCopies(index), [
    { from: 'guides/safety-rules/1.2.0.md', to: 'guides/safety-rules/latest.md' },
    { from: 'guides/safety-rules/1.2.0', to: 'guides/safety-rules/latest' },
  ])
})

test('조각으로 나누기 전의 태그에는 조각이 없다', () => {
  assert.deepEqual(listParts('safety-rules-v1.0.0'), [])
})

const VERSION = read('rules/safety-rules/version.txt').trim()
const TAG = `safety-rules-v${VERSION}`

test('게시되는 safety-rules 원문은 설치 지시문이고 ref가 그 버전 태그다', () => {
  const { main, guide } = renderSafetyRules(TAG, VERSION, readWorkingTree)
  const lines = main.split('\n')
  // design-system 설치 지시문과 같은 머리: 첫 문단 뒤에 저장소 · 가져올 위치(ref)
  assert.equal(lines[2], '저장소: https://github.com/daewoong-axtf/ax-kit')
  assert.equal(lines[3], `가져올 위치(ref): ${TAG}`)
  assert.ok(main.includes(`git clone --depth 1 --branch ${TAG} https://github.com/daewoong-axtf/ax-kit.git`))
  assert.ok(main.includes(`https://daewoong-axtf.github.io/ax-kit/guides/safety-rules/${VERSION}/${GUIDE_FILE_NAME}`))
  assert.ok(!main.includes('{{'))
  // 짧은 지시문이다 — 긴 파일을 끝까지 읽지 못하는 도구가 있어 통합본 대신 이것을 게시한다
  assert.ok(lines.length <= 40, `설치 지시문이 ${lines.length}줄이다`)
  // 조각을 모두 이름으로 가리키고, 늘 읽는 세 개를 진입 파일에서 부른다
  for (const { file } of PARTS) assert.ok(main.includes(`\`${file}\``), file)
  assert.ok(main.includes('rules/safety-rules/parts/'))
  // 적힌 개수도 조각 수와 같다
  assert.equal(PARTS.length, 12)
  assert.ok(main.includes('조각 파일 열두 개로') && main.includes('파일 열두 개('))
  // 통합본은 대체 수단으로 함께 게시한다(표지를 뗀 저장소 사본 그대로)
  assert.equal(guide, stripReleaseMarkers(read('rules/safety-rules/daewoong-coding-guide.md')))
})

test('설치 지시문이 없는 태그(3.0.3까지)는 예전처럼 통합본을 게시한다', () => {
  assert.equal(readSourceIfAny('safety-rules-v3.0.3', SAFETY_SETUP_PATH), null)
  const { main, guide } = renderSafetyRules('safety-rules-v3.0.3', '3.0.3', (p) => readSourceIfAny('safety-rules-v3.0.3', p))
  assert.equal(guide, undefined)
  assert.match(main, /^# AI로 만든 웹앱 최소 안전 규칙 \(v3\.0\.3\)\n/)
})

test('이미 있는 태그 중 설치 지시문이 있는 것은 ref가 자기 태그다', () => {
  const tags = execFileSync('git', ['tag', '--list', 'safety-rules-v*'], { encoding: 'utf8' }).split('\n').filter(Boolean)
  for (const tag of tags) {
    const version = parseTag(tag)!.version
    const { main, guide } = renderSafetyRules(tag, version, (p) => readSourceIfAny(tag, p))
    if (guide === undefined) continue
    assert.ok(main.includes(`가져올 위치(ref): ${tag}\n`), tag)
    assert.ok(main.includes(`--branch ${tag} `), tag)
  }
})

test('설치 지시문 버전의 files는 조각만 그대로 싣고, 통합본은 guidePath로 따로 알린다 — AppHub가 받는 경로는 바뀌지 않는다', () => {
  const parts = PARTS.map((p) => p.file).sort()
  const index = buildIndex([
    { slug: 'safety-rules', version: '3.0.3', updatedAt: '2026-12-10', files: parts },
    { slug: 'safety-rules', version: '3.1.0', updatedAt: '2026-12-14', files: parts, setup: true },
  ])
  const [v310, v303] = index.guides['safety-rules'].versions
  for (const v of [v310, v303]) {
    assert.equal(v.path, `guides/safety-rules/${v.version}.md`)
    assert.deepEqual(
      v.files,
      parts.map((name) => ({ name, path: `guides/safety-rules/${v.version}/${name}` })),
    )
  }
  assert.ok(!v310.files!.some((f) => f.name === GUIDE_FILE_NAME), '통합본은 조각 목록에 넣지 않는다')
  assert.equal(v310.guidePath, `guides/safety-rules/3.1.0/${GUIDE_FILE_NAME}`)
  assert.equal(v303.guidePath, 'guides/safety-rules/3.0.3.md')
  // 최신이 설치 지시문이면 받는 파일 이름도 지시문 이름이다
  assert.equal(index.guides['safety-rules'].fileName, 'daewoong-safety-rules.md')
  // latest/ 폴더를 통째로 복사하므로 통합본도 latest/daewoong-coding-guide.md로 나간다
  assert.deepEqual(latestCopies(index), [
    { from: 'guides/safety-rules/3.1.0.md', to: 'guides/safety-rules/latest.md' },
    { from: 'guides/safety-rules/3.1.0', to: 'guides/safety-rules/latest' },
  ])
  const ds = buildIndex([{ slug: 'design-system', version: '1.6.0', updatedAt: '2026-12-01' }])
  assert.ok(!('guidePath' in ds.guides['design-system'].versions[0]))
})

test('작업 트리의 조각 목록은 PARTS와 같다 — 조각 이름이 바뀌면 AppHub 계약 변경이다', () => {
  assert.deepEqual(listParts('HEAD'), PARTS.map((p) => p.file).sort())
})
