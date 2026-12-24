import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { VERSION } from "../src/log.ts";

const read = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const source = read("src/log.ts");

test("받는 저장소는 src/log.ts 한 파일만 복사한다 — import · require가 없다", () => {
  assert.doesNotMatch(source, /^\s*import\s/m);
  assert.doesNotMatch(source, /^\s*export\s+(\*|\{[^}]*\})\s+from\s/m);
  assert.doesNotMatch(source, /\brequire\(|\bimport\(/);
});

test("타입만 지워서 돌지 않는 문법(enum · namespace · 생성자 매개변수 속성)을 쓰지 않는다 — ax-app-hub-fe는 node --test로 .ts를 바로 돌린다", () => {
  assert.doesNotMatch(source, /^\s*(export\s+)?(const\s+)?enum\s/m);
  assert.doesNotMatch(source, /^\s*(export\s+)?(declare\s+)?namespace\s/m);
  assert.doesNotMatch(source, /constructor\([^)]*\b(public|private|protected|readonly)\s/);
});

test("VERSION 줄은 package.json 버전과 같고 release-please 표지가 붙어 있다", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(VERSION, pkg.version);
  assert.match(source, /^export const VERSION = "\d+\.\d+\.\d+"; \/\/ x-release-please-version$/m);
});

test("package.json은 src/log.ts를 내보낸다", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.exports["."], "./src/log.ts");
  assert.deepEqual(pkg.files, ["src/log.ts"]);
  assert.equal(pkg.private, true, "GitHub Packages · npm에 올리지 않는다 (README 전달 방식)");
});

test("register는 process.env.NEXT_RUNTIME을 글자 그대로 읽는다 — Next.js가 빌드 때 바꿔 넣는 식이다 (standalone server.js는 실행 중에 채우지 않는다, PR #101 리뷰 B-1)", () => {
  assert.match(source, /\bprocess\.env\.NEXT_RUNTIME\b/);
  // 변수를 거친 읽기(env.NEXT_RUNTIME · env["NEXT_RUNTIME"])는 주입한 env(options.env)일 때만 허용한다
  const indirect = source.match(/(?<!process\.)(?<!options\.)\benv(\.NEXT_RUNTIME|\[["']NEXT_RUNTIME["']\])/g) ?? [];
  assert.deepEqual(indirect, []);
  assert.doesNotMatch(source, /const\s*\{[^}]*NEXT_RUNTIME[^}]*\}\s*=\s*process\.env/);
});
