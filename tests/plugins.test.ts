import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { PARTS, stripReleaseMarkers } from '../scripts/build-rules.ts'
import { SAFETY_SETUP_PATH, listParts, readSource } from '../scripts/build-site.ts'

// 플러그인 하나를 넣을 때 고치는 곳: plugins/<이름>/ · marketplace.json · release-please-config · manifest · version.txt
const read = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const json = (p: string) => JSON.parse(read(p))
const dirs = (p: string): string[] =>
  readdirSync(new URL(`../${p}`, import.meta.url), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()

const plugins = dirs('plugins')

/** SKILL.md 머리의 --- 블록에서 한 줄짜리 값만 읽는다. 감싼 따옴표는 벗긴다 */
function frontmatter(md: string): Record<string, string> {
  const block = md.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? ''
  return Object.fromEntries(
    block.split('\n').flatMap((line) => {
      const m = line.match(/^([\w-]+):\s*(.*)$/)
      return m ? [[m[1], m[2].replace(/^"(.*)"$/, '$1')]] : []
    }),
  )
}

test('마켓플레이스 항목과 plugins/ 폴더가 1:1이고 source는 상대 경로다', () => {
  const market = json('.claude-plugin/marketplace.json')
  assert.equal(market.name, 'ax-kit')
  assert.equal(market.owner.name, 'daewoong-axtf')
  assert.ok(plugins.length > 0)
  assert.deepEqual(market.plugins.map((p: { name: string }) => p.name).sort(), plugins)
  for (const entry of market.plugins) {
    assert.equal(entry.source, `./plugins/${entry.name}`)
    assert.ok(!('version' in entry), `${entry.name}: 버전은 plugin.json에만 둔다`)
  }
})

test('plugin.json 이름은 폴더, 버전은 manifest · version.txt와 같다', () => {
  const manifest = json('.release-please-manifest.json')
  for (const n of plugins) {
    const plugin = json(`plugins/${n}/.claude-plugin/plugin.json`)
    assert.equal(plugin.name, n)
    assert.match(plugin.version, /^\d+\.\d+\.\d+$/)
    assert.equal(manifest[`plugins/${n}`], plugin.version, `${n}: manifest`)
    assert.equal(read(`plugins/${n}/version.txt`).trim(), plugin.version, `${n}: version.txt`)
    assert.ok(plugin.description, `${n}: description`)
  }
})

test('스킬 frontmatter name은 폴더 이름, description은 1,024자 이하', () => {
  for (const n of plugins) {
    const skills = dirs(`plugins/${n}/skills`)
    assert.ok(skills.length > 0, `${n}: 스킬이 없다`)
    for (const s of skills) {
      const fm = frontmatter(read(`plugins/${n}/skills/${s}/SKILL.md`))
      assert.equal(fm.name, s)
      assert.ok(fm.description && fm.description.length <= 1024, `${s}: description`)
    }
  }
})

test('플러그인마다 release-please 패키지가 있고 릴리즈 PR은 폴더마다 따로다', () => {
  const config = json('release-please-config.json')
  assert.equal(config['separate-pull-requests'], true)
  for (const n of plugins) {
    assert.deepEqual(config.packages[`plugins/${n}`], {
      'release-type': 'simple',
      component: n,
      'extra-files': [{ type: 'json', path: '.claude-plugin/plugin.json', jsonpath: '$.version' }],
    })
  }
})

test('플러그인 설명에 Notion 연결이 필요하다고 알린다', () => {
  for (const n of ['ax']) {
    assert.match(json(`plugins/${n}/.claude-plugin/plugin.json`).description, /Notion/)
  }
})

test('plugins/README.md는 모든 플러그인과 Notion 연결 안내를 담고, 루트 README · AGENTS.md가 가리킨다', () => {
  const guide = read('plugins/README.md')
  for (const n of plugins) assert.ok(guide.includes(`${n}@ax-kit`), `${n}: 설치 명령이 없다`)
  assert.ok(guide.includes('/plugin marketplace add daewoong-axtf/ax-kit'))
  assert.match(guide, /Notion/)
  assert.ok(read('README.md').includes('(plugins/README.md'))
  assert.ok(read('AGENTS.md').includes('(plugins/README.md)'))
})

test('dds 플러그인은 dds 스킬과 그 절을 부르는 setup · update · check 스킬을 담는다', () => {
  assert.deepEqual(dirs('plugins/dds/skills'), ['check', 'dds', 'setup', 'update'])
  // 짧은 스킬은 절차를 복사하지 않고 dds 스킬 원문을 가리킨다
  for (const n of ['setup', 'update', 'check']) {
    assert.ok(read(`plugins/dds/skills/${n}/SKILL.md`).includes('../dds/SKILL.md'), n)
  }
})

test('dds 스킬의 업데이트는 절차를 지어내지 않고 받은 버전의 update-prompt.md를 따른다', () => {
  const skill = read('plugins/dds/skills/dds/SKILL.md')
  const path = 'design-system/design/ai/update-prompt.md'
  assert.ok(skill.includes(path), `${path}를 가리키지 않는다`)
  assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), `${path}가 없다`)
  assert.ok(skill.includes('https://github.com/daewoong-axtf/ax-kit.git'))
  assert.ok(skill.includes('https://daewoong-axtf.github.io/ax-kit/guides/index.json'))
  assert.ok(read('plugins/README.md').includes('/dds:update'))
  assert.ok(skill.includes('mktemp -d'))
  // 절차가 처음 들어가는 릴리즈를 문서와 스킬이 같은 말로 알린다
  for (const p of ['plugins/README.md', 'design-system/README.md', 'plugins/dds/skills/dds/SKILL.md']) {
    assert.ok(read(p).includes('1.5.0 다음 design-system 릴리즈'), p)
  }
})

test('rules 플러그인의 safety-rules 스킬은 규칙을 복사해 두지 않고 릴리즈된 원문을 받아 넣는다', () => {
  assert.deepEqual(dirs('plugins/rules/skills'), ['apply', 'safety-rules'])
  // apply는 절차를 복사하지 않고 safety-rules 스킬 원문을 가리킨다
  assert.ok(read('plugins/rules/skills/apply/SKILL.md').includes('../safety-rules/SKILL.md'))
  const skill = read('plugins/rules/skills/safety-rules/SKILL.md')
  assert.ok(skill.includes('https://daewoong-axtf.github.io/ax-kit/guides/index.json'))
  assert.ok(skill.includes('guides["safety-rules"]'))
  // 예전에 넣은 통합본을 알아보는 첫 줄은 게시본(release-please 표지를 뗀 통합본)과 같아야 한다
  assert.ok(skill.includes('daewoong-coding-guide.md'))
  const published = stripReleaseMarkers(read('rules/safety-rules/daewoong-coding-guide.md'))
  const title = published.split('\n')[0].replace(/\(v[\d.]+\)$/, '(vX.Y.Z)')
  assert.ok(skill.includes(title), `통합본 첫 줄 모양이 다르다: ${title}`)
  assert.ok(skill.includes('mktemp'))
})

test('rules 플러그인과 설치 지시문은 같은 결과를 만든다 — 서로 되돌리지 않는다', () => {
  const skill = read('plugins/rules/skills/safety-rules/SKILL.md')
  const setup = read('rules/safety-rules/setup-prompt.md')
  // 조각을 같은 이름으로 같은 곳(저장소의 태그 안 parts/)에서 받는다
  for (const { file } of PARTS) {
    assert.ok(skill.includes(`\`${file}\``), `스킬에 ${file}이 없다`)
    assert.ok(setup.includes(`\`${file}\``), `설치 지시문에 ${file}이 없다`)
  }
  for (const text of [skill, setup]) assert.ok(text.includes('rules/safety-rules/parts/'))
  assert.ok(skill.includes('git clone --depth 1 --branch safety-rules-v<버전> https://github.com/daewoong-axtf/ax-kit.git'))
  // 진입 파일에 넣는 제목과 규칙 줄이 한 글자도 같다
  const rule = setup.split('\n').find((l) => l.startsWith('   "작업 전에'))?.trim().replace(/^"|"$/g, '')
  assert.ok(rule, '설치 지시문 4번의 규칙 줄을 찾지 못했다')
  assert.ok(skill.includes(`## 최소 안전 규칙\n\n${rule}\n`), '스킬의 진입 파일 블록이 설치 지시문 4번 규칙 줄과 다르다')
  assert.ok(setup.includes('`## 최소 안전 규칙`'))
  for (const line of ['@WORKFLOW.md', '@SECURITY.md', '@COMMIT.md']) {
    assert.ok(skill.includes(line) && setup.includes(line), line)
  }
  // 조각을 더한 버전으로 올리면 새 조각을 넣고, 조각 목록이 다른 이전 규칙 줄은 더하지 않고 바꾼다
  const oldRule = '이전 버전이 넣은 규칙 줄("작업 전에 WORKFLOW.md, SECURITY.md, COMMIT.md를 처음부터 끝까지 읽고 따른다."로 시작하고 조각 목록만 다른 줄)이 있으면 더하지 말고'
  assert.ok(rule.startsWith('작업 전에 WORKFLOW.md, SECURITY.md, COMMIT.md를 처음부터 끝까지 읽고 따른다.'))
  for (const text of [skill, setup]) assert.ok(text.includes(oldRule))
  // 같은 기록 파일, 같은 충돌 규칙
  for (const text of [skill, setup]) {
    assert.ok(text.includes('docs/safety-rules.md'))
    assert.ok(text.includes('GitHub 보안 정책'))
    assert.ok(text.includes('daewoong-coding-guide.md'))
  }
  // AppHub로 만든 앱(APPHUB.md)은 파일을 하나도 바꾸지 않고 끝낸다. 같은 문장이 받기 · 바꾸기보다 앞에 한 번만 있다
  const apphub = setup.split('\n').find((l) => l.includes('`APPHUB.md`가 있으면'))?.trim()
  assert.ok(apphub, '설치 지시문에 APPHUB.md 확인이 없다')
  assert.ok(apphub.includes('이 앱의 규칙 파일은 AppHub가 관리하고 최신화한다'))
  assert.ok(apphub.includes('어떤 파일도 바꾸지 않는다'))
  const steps = skill.slice(skill.indexOf('## 순서'))
  for (const [name, text, first] of [
    ['설치 지시문', setup, 'git clone'],
    ['스킬', steps, '1. **넣을 버전을 정한다.**'],
  ]) {
    assert.equal(text.split(apphub).length, 2, `${name}: APPHUB.md 문장이 다르거나 여러 번 있다`)
    assert.ok(text.indexOf(apphub) < text.indexOf(first), `${name}: APPHUB.md 확인이 받기보다 뒤에 있다`)
    assert.ok(!text.slice(text.indexOf(first)).includes('APPHUB.md'), `${name}: APPHUB.md 예외가 다른 단계에 남아 있다`)
  }
  // 설치를 마친 뒤 마지막 단계에서 검사할지 한 번만 묻는다. 단계 본문이 한 글자도 같다
  const ask = setup.match(/^8\. ([\s\S]*?)\n\n/m)?.[1]
  assert.ok(ask, '설치 지시문 8번(검사 질문)을 찾지 못했다')
  assert.ok(steps.includes(`\n9. **검사할지 묻는다.** ${ask}\n\n## 멈출 때`), '스킬 9번이 설치 지시문 8번과 다르거나 마지막 단계가 아니다')
  const question = '규칙을 넣었어요. 이미 만든 앱이니 지금 규칙을 얼마나 지키는지 검사해 점수를 알려 드릴까요?'
  for (const text of [skill, setup]) assert.equal(text.split(question).length, 2, '검사 질문이 없거나 여러 번 있다')
  assert.ok(!read('plugins/rules/skills/apply/SKILL.md').includes(question), 'apply는 safety-rules 스킬의 질문을 되풀이하지 않는다')
  // 질문이 가리키는 절이 AX-CHECK.md에 있다
  const axCheck = read('rules/safety-rules/parts/AX-CHECK.md')
  for (const heading of ['리포트', '검사 후 안내']) {
    assert.ok(ask.includes(`"${heading}"`) && axCheck.includes(`\n## ${heading}\n`), heading)
  }
  // 스킬은 통합본을 더는 넣지 않는다
  assert.ok(!skill.includes('`daewoong-coding-guide.md`로 그대로 복사'))
  assert.ok(!skill.includes('\n@daewoong-coding-guide.md\n'))
  assert.ok(read('plugins/README.md').includes('/rules:safety-rules'))
  assert.ok(read('README.md').includes('/rules:safety-rules'))
  assert.ok(read('plugins/README.md').includes('--skill safety-rules'))
})

test('safety-rules 스킬은 조각 수가 다른 이전 버전도 그 버전의 조각 목록대로 넣는다', () => {
  const skill = read('plugins/rules/skills/safety-rules/SKILL.md')
  assert.ok(skill.includes('`files[].name`으로 정한다'))
  // 절차에 개수를 고정해 두지 않는다 — 3.1.0은 아홉 개, 4.0.0은 열 개(DATABASE.md), 그 뒤에 MIGRATE-MYSQL.md · MIGRATE-MONGODB.md가 더해졌다
  assert.doesNotMatch(skill.slice(skill.indexOf('## 순서')), /(아홉|열|열두) (개|파일)/)
  // 그 버전에 없는 이름을 빼면 그 버전의 설치 지시문과 같은 줄이 된다
  const line = (text: string) => text.split('\n').find((l) => l.startsWith('작업 전에') || l.startsWith('   "작업 전에'))!.trim().replace(/^"|"$/g, '')
  for (const [version, count, missing] of [
    ['4.0.0', 10, ['MIGRATE-MYSQL.md', 'MIGRATE-MONGODB.md']],
    ['3.1.0', 9, ['DATABASE.md', 'MIGRATE-MYSQL.md', 'MIGRATE-MONGODB.md']],
  ] as const) {
    const tag = `safety-rules-v${version}`
    const files = listParts(tag)
    assert.equal(files.length, count, tag)
    assert.deepEqual(PARTS.map((p) => p.file).filter((f) => !files.includes(f)).sort(), [...missing].sort(), tag)
    const trimmed = missing.reduce((text, name) => text.replace(new RegExp(`(, )?${name.replace('.', '\\.')}`), ''), line(skill))
    assert.equal(trimmed, line(readSource(tag, SAFETY_SETUP_PATH)), tag)
  }
})
