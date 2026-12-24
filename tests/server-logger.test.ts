import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// 서버 로그 공통 코드(server-logger/)를 저장소에 넣을 때 고치는 곳: pnpm-workspace · release-please-config · 루트 test · README · AGENTS.md
const read = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const json = (p: string) => JSON.parse(read(p))

test('server-logger는 release-please node 패키지로 따로 릴리즈하고 릴리즈 때 src/log.ts의 VERSION도 올린다', () => {
  const pkg = json('release-please-config.json').packages['server-logger']
  assert.deepEqual(pkg, {
    'release-type': 'node',
    component: 'server-logger',
    'package-name': 'server-logger',
    'initial-version': '1.0.0',
    'extra-files': [{ type: 'generic', path: 'src/log.ts' }],
  })
  // manifest에 아직 없으면 첫 릴리즈는 initial-version(1.0.0)이다. 있으면 package.json과 같아야 한다
  const manifest = json('.release-please-manifest.json')
  if (manifest['server-logger'] !== undefined) assert.equal(manifest['server-logger'], json('server-logger/package.json').version)
})

test('루트 pnpm test가 server-logger 타입 확인과 시험을 돌린다 — check.yml · release.yml의 test가 막는다', () => {
  assert.match(read('pnpm-workspace.yaml'), /\n {2}- server-logger\n/)
  const script: string = json('package.json').scripts.test
  assert.ok(script.includes('pnpm -C server-logger typecheck'), script)
  assert.ok(script.includes('pnpm -C server-logger test'), script)
})

test('루트 README · AGENTS.md가 server-logger 안내를 가리킨다', () => {
  assert.ok(read('README.md').includes('(server-logger/README.md)'))
  assert.ok(read('AGENTS.md').includes('(server-logger/README.md)'))
})
