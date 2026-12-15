// GitHub Pages에 올릴 _site/를 만든다. 매번 git 태그만 보고 처음부터 만든다
//   index.html · design/          디자인 시스템 카탈로그 (HEAD의 design-system/)
//   guides/index.json             문서별 최신 버전 · 기준일 · 경로 — AX Desk가 읽는다
//   guides/<slug>/<version>.md    태그마다 한 파일. 한 번 올린 버전은 바뀌지 않는다
//                                 design-system은 설치 지시문(setup-prompt.md), safety-rules는 설치 지시문이 생긴 버전부터
//                                 설치 지시문(rules/safety-rules/setup-prompt.md), 그 전 버전은 통합본이다
//   guides/safety-rules/<version>/<조각>.md   통합본을 이루는 조각(parts/). 조각이 생긴 버전부터 있다
//   guides/safety-rules/<version>/daewoong-coding-guide.md   설치 지시문이 생긴 버전부터 통합본은 여기 둔다(대체 수단).
//                                 index.json의 versions[].guidePath가 버전마다 통합본 경로를 알려 준다
//   node scripts/build-site.ts <outDir>
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripReleaseMarkers } from './build-rules.ts'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const REPOSITORY = 'https://github.com/daewoong-axtf/ax-kit'
const PAGES = 'https://daewoong-axtf.github.io/ax-kit'

export type Slug = 'design-system' | 'safety-rules'

/** 받기 버튼이 쓰는 파일 이름 */
const FILE_NAMES: Record<Slug, string> = {
  'design-system': 'daewoong-design-system.md',
  'safety-rules': 'daewoong-safety-rules.md',
}

/** 통합본 파일 이름. 설치 지시문이 생긴 버전부터 Pages의 guides/safety-rules/<version>/에 이 이름으로 둔다 */
export const GUIDE_FILE_NAME = 'daewoong-coding-guide.md'

/** safety-rules 설치 지시문. 이 파일이 있는 태그부터 guides/safety-rules/<version>.md가 설치 지시문이다 */
export const SAFETY_SETUP_PATH = 'rules/safety-rules/setup-prompt.md'

export interface GuideVersion {
  version: string
  updatedAt: string
  path: string
  /** safety-rules만: 한 파일 통합본 경로. 설치 지시문이 생기기 전 버전은 path와 같다 */
  guidePath?: string
  /** 통합본을 이루는 조각. 조각으로 나누기 전의 버전에는 없다 */
  files?: { name: string; path: string }[]
}

export interface GuideIndex {
  guides: Record<string, { fileName: string; latest: string; versions: GuideVersion[] }>
}

/** v1.2.0처럼 접두사 없는 태그는 폴더를 나누기 전의 디자인 시스템 릴리즈다 */
export function parseTag(tag: string): { slug: Slug; version: string } | null {
  const m = tag.match(/^(?:(design-system|safety-rules)-)?v(\d+\.\d+\.\d+)$/)
  if (!m) return null
  return { slug: (m[1] as Slug | undefined) ?? 'design-system', version: m[2] }
}

export function sourcePath(slug: Slug, tag: string): string {
  if (slug === 'safety-rules') return 'rules/safety-rules/daewoong-coding-guide.md'
  return tag.startsWith('v') ? 'design/ai/setup-prompt.md' : 'design-system/design/ai/setup-prompt.md'
}

/** 최소 안전 규칙 조각이 있는 폴더 */
export const PARTS_PATH = 'rules/safety-rules/parts'

/** 그 태그의 조각 파일 이름. 조각으로 나누기 전의 태그면 빈 배열 */
export function listParts(tag: string): string[] {
  try {
    const out = execFileSync('git', ['ls-tree', '--name-only', `${tag}:${PARTS_PATH}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    return out.split('\n').filter((name) => name.endsWith('.md'))
  } catch {
    return []
  }
}

export function fillPrompt(raw: string, ref: string, vars: Record<string, string> = {}): string {
  let out = raw.replaceAll('{{REPOSITORY}}', REPOSITORY).replaceAll('{{REF}}', ref)
  for (const [key, value] of Object.entries(vars)) out = out.replaceAll(`{{${key}}}`, value)
  if (out.includes('{{')) throw new Error(`설정 프롬프트(${ref})에 채우지 못한 자리표시자가 있다`)
  return out
}

const compare = (a: string, b: string): number => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}

/** 설치 지시문이 생긴 버전의 통합본 경로(Pages 기준) */
export function guidePathOf(version: string): string {
  return `guides/safety-rules/${version}/${GUIDE_FILE_NAME}`
}

/**
 * safety-rules 한 버전의 게시물. 설치 지시문(SAFETY_SETUP_PATH)이 있는 태그면 <version>.md는 지시문, 통합본은 <version>/daewoong-coding-guide.md.
 * 없는 태그(3.0.3까지)는 <version>.md가 통합본이다. read는 그 태그의 파일을 읽고 없으면 null
 */
export function renderSafetyRules(
  tag: string,
  version: string,
  read: (path: string) => string | null,
): { main: string; guide?: string } {
  const guide = read(sourcePath('safety-rules', tag))
  if (guide === null) throw new Error(`${tag}에 ${sourcePath('safety-rules', tag)}가 없다`)
  // 통합본의 release-please 표지(버전 · 기준일 줄)는 저장소에만 두고 게시본에서는 뗀다
  const published = stripReleaseMarkers(guide)
  const setup = read(SAFETY_SETUP_PATH)
  if (setup === null) return { main: published }
  return { main: fillPrompt(setup, tag, { GUIDE_URL: `${PAGES}/${guidePathOf(version)}` }), guide: published }
}

export function buildIndex(
  entries: { slug: Slug; version: string; updatedAt: string; files?: string[]; setup?: boolean }[],
): GuideIndex {
  const guides: GuideIndex['guides'] = {}
  for (const slug of Object.keys(FILE_NAMES) as Slug[]) {
    const versions = entries
      .filter((e) => e.slug === slug)
      .sort((a, b) => compare(b.version, a.version))
      .map(({ version, updatedAt, files, setup }) => ({
        version,
        updatedAt,
        path: `guides/${slug}/${version}.md`,
        ...(slug === 'safety-rules' ? { guidePath: setup ? guidePathOf(version) : `guides/${slug}/${version}.md` } : {}),
        ...(files?.length ? { files: files.map((name) => ({ name, path: `guides/${slug}/${version}/${name}` })) } : {}),
      }))
    if (!versions.length) continue
    // 최신 safety-rules가 설치 지시문이 생기기 전 버전이면 받는 파일은 아직 통합본이다
    const fileName = slug === 'safety-rules' && versions[0].guidePath === versions[0].path ? GUIDE_FILE_NAME : FILE_NAMES[slug]
    guides[slug] = { fileName, latest: versions[0].version, versions }
  }
  return { guides }
}

/** 가이드마다 최신 버전을 latest.md로 한 벌 더 — 버전이 올라도 바뀌지 않는 링크. 조각이 있으면 latest/ 폴더도 낸다 */
export function latestCopies(index: GuideIndex): { from: string; to: string }[] {
  return Object.entries(index.guides).flatMap(([slug, guide]) => {
    const latest = guide.versions.find((v) => v.version === guide.latest)!
    const copies = [{ from: latest.path, to: `guides/${slug}/latest.md` }]
    if (latest.files?.length) copies.push({ from: `guides/${slug}/${latest.version}`, to: `guides/${slug}/latest` })
    return copies
  })
}

/** 태그 날짜를 한국 시간 YYYY-MM-DD로 */
export function kstDate(iso: string): string {
  return new Date(Date.parse(iso) + 9 * 3600_000).toISOString().slice(0, 10)
}

/** 그 태그에 파일이 없으면 null */
export function readSourceIfAny(tag: string, path: string): string | null {
  try {
    return readSource(tag, path)
  } catch {
    return null
  }
}

export function readSource(tag: string, path: string): string {
  try {
    return execFileSync('git', ['show', `${tag}:${path}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  } catch {
    throw new Error(`${tag}에 ${path}가 없다`)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2]
  if (!out) throw new Error('사용법: build-site.ts <outDir>')
  rmSync(out, { recursive: true, force: true })
  cpSync(join(ROOT, 'design-system/design'), join(out, 'design'), { recursive: true })
  cpSync(join(ROOT, 'design-system/index.html'), join(out, 'index.html'))

  // annotated 태그는 태그 날짜, 아니면 커밋 날짜
  const refs = execFileSync('git', ['for-each-ref', 'refs/tags', '--format=%(refname:short)%09%(creatordate:iso-strict)'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  const entries = []
  for (const line of refs.split('\n').filter(Boolean)) {
    const [tag, date] = line.split('\t')
    const parsed = parseTag(tag)
    if (!parsed) continue
    const rendered =
      parsed.slug === 'design-system'
        ? { main: fillPrompt(readSource(tag, sourcePath(parsed.slug, tag)), tag) }
        : renderSafetyRules(tag, parsed.version, (path) => readSourceIfAny(tag, path))
    mkdirSync(join(out, 'guides', parsed.slug), { recursive: true })
    writeFileSync(join(out, 'guides', parsed.slug, `${parsed.version}.md`), rendered.main)
    const files = parsed.slug === 'safety-rules' ? listParts(tag) : []
    const versionDir = join(out, 'guides', parsed.slug, parsed.version)
    for (const name of files) {
      mkdirSync(versionDir, { recursive: true })
      writeFileSync(join(versionDir, name), readSource(tag, `${PARTS_PATH}/${name}`))
    }
    // 통합본은 조각 목록(files)에 넣지 않는다 — AppHub는 files의 이름만 받는다
    if (rendered.guide !== undefined) {
      mkdirSync(versionDir, { recursive: true })
      writeFileSync(join(versionDir, GUIDE_FILE_NAME), rendered.guide)
    }
    entries.push({ ...parsed, updatedAt: kstDate(date), files, setup: rendered.guide !== undefined })
  }
  const index = buildIndex(entries)
  writeFileSync(join(out, 'guides/index.json'), `${JSON.stringify(index, null, 2)}\n`)
  for (const { from, to } of latestCopies(index)) cpSync(join(out, from), join(out, to), { recursive: true })
  console.log(`${out}: ${entries.map((e) => `${e.slug}@${e.version}`).join(', ')}`)
}
