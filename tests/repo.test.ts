import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('설정 프롬프트는 폴더를 나누기 전 태그(v1.2.0까지)의 design/도 읽는다', () => {
  const step3 = read('design-system/design/ai/setup-prompt.md').split('\n').find((l) => l.startsWith('3. '))
  assert.ok(step3?.includes('`design-system/design/`'))
  assert.ok(step3?.includes('v1.2.0까지'), '옛 태그 구조 안내가 없다')
})

test('테스트를 통과해야 릴리즈 PR · 릴리즈가 만들어진다', () => {
  const yml = read('.github/workflows/release.yml')
  const job = yml.slice(yml.indexOf('\n  release-please:'), yml.indexOf('\n  prepare-pr:'))
  assert.match(job, /needs: test/)
  assert.match(yml, /\n {2}test:\n[\s\S]*?pnpm test/)
})

test('릴리즈 뒤 Pages 배포는 앞 단계가 실패해도 돈다', () => {
  const yml = read('.github/workflows/release.yml')
  const step = yml.slice(yml.indexOf('- name: Deploy Pages'))
  assert.match(step.split('\n').slice(0, 3).join('\n'), /if: always\(\)/)
})

test('전환 전에 만든 브랜치는 rebase해야 한다고 안내한다', () => {
  assert.match(read('README.md'), /rebase/)
})

test('릴리즈 PR이 폴더마다 따로여도 디자인 시스템 PR 브랜치에만 준비 커밋을 한다', () => {
  const yml = read('.github/workflows/release.yml')
  assert.doesNotMatch(yml, /fromJSON\(steps\.rp\.outputs\.pr\)/)
  assert.match(yml, /ds_pr_branch:.*release-please--branches--main--components--design-system/)
  const job = yml.slice(yml.indexOf('\n  prepare-pr:'), yml.indexOf('\n  check-release-prs:'))
  assert.match(job, /if: needs\.release-please\.outputs\.ds_pr_branch != ''/)
  assert.match(job, /ref: \$\{\{ needs\.release-please\.outputs\.ds_pr_branch \}\}/)
})

test('main 대상 PR마다 가드 테스트와 생성 파일 차이를 확인한다', () => {
  const yml = read('.github/workflows/check.yml')
  assert.match(yml, /\non:\n {2}pull_request:\n {4}branches: \[main\]\n {2}workflow_dispatch:/)
  assert.match(yml, /pnpm install --frozen-lockfile/)
  assert.match(yml, /- run: pnpm test/)
  assert.match(yml, /pnpm build:rules\n\s+pnpm -C design-system build\n\s+if ! git diff --exit-code/)
})

test('GITHUB_TOKEN이 만든 릴리즈 PR에도 준비 커밋 뒤 check.yml을 돌린다', () => {
  const yml = read('.github/workflows/release.yml')
  const job = yml.slice(yml.indexOf('\n  check-release-prs:'), yml.indexOf('\n  after-release:'))
  assert.match(job, /needs: \[release-please, prepare-pr\]/, '디자인 시스템 준비 커밋이 붙은 뒤에 돌아야 그 커밋에 체크가 붙는다')
  assert.match(job, /if: always\(\) && needs\.release-please\.result == 'success'/)
  assert.match(job, /startswith\("release-please--branches--main--"\)/)
  assert.match(job, /select\(\.isCrossRepository \| not\)/, '포크 PR은 부르지 않는다')
  assert.match(job, /gh workflow run check\.yml --repo "\$GITHUB_REPOSITORY" --ref "\$branch"/)
})

test('릴리즈 PR의 필수 체크 check는 실제 검사 결과로만 채운다', () => {
  const yml = read('.github/workflows/check.yml')
  const at = yml.indexOf('\n  report-release-check:')
  assert.ok(at > 0, 'workflow_dispatch로 돈 체크는 필수 체크로 세지 않아 커밋 상태가 필요하다')
  const job = yml.slice(at)
  assert.match(job, /needs: check\n/)
  // 실패해도 돌아 failure를 남기고, 사람이 연 PR · 포크 PR(pull_request)에서는 돌지 않는다
  assert.match(job, /!cancelled\(\) && github\.event_name == 'workflow_dispatch' &&\n\s+startsWith\(github\.ref, 'refs\/heads\/release-please--branches--main--'\)/)
  assert.match(job, /RESULT: \$\{\{ needs\.check\.result \}\}/)
  assert.match(job, /if \[ "\$RESULT" = "success" \]; then state=success; else state=failure; fi/)
  assert.match(job, /statuses\/\$GITHUB_SHA"[\s\S]*-f context=check /)
  // 쓰기 권한은 저장소 코드를 실행하지 않는 이 잡에만 준다
  assert.match(job, /permissions:\n {6}statuses: write\n {4}steps:/)
  assert.doesNotMatch(job, /\buses:/)
  assert.doesNotMatch(yml.slice(0, at), /: write/)
})

test('Release 워크플로는 한 번에 하나씩 돈다 — 두 실행이 같은 릴리즈 PR 브랜치를 함께 고치지 않는다', () => {
  const yml = read('.github/workflows/release.yml')
  assert.match(yml, /\nconcurrency:\n {2}group: release\n {2}cancel-in-progress: false\n/)
})

test('디자인 시스템 설치 ref와 업데이트 기록은 지금 버전을 가리킨다 — 다르면 릴리즈 PR에 준비 커밋(prepare-pr)이 아직 없다', () => {
  const pkg = JSON.parse(read('design-system/package.json'))
  assert.equal(pkg.designSystem.ref, `design-system-v${pkg.version}`)
  assert.ok(read('design-system/design/catalog.html').includes(`<strong>v${pkg.version}</strong>`), `업데이트 기록에 v${pkg.version}이 없다`)
})
