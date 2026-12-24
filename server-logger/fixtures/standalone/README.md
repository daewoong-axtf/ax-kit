# standalone 확인용 Next.js 앱

`tests/standalone.test.ts`가 쓰는 받는 저장소 모양의 앱이다. 두 FE 레포는 `output: "standalone"`으로 빌드해 `node server.js`로 운영한다.
시험은 `src/log.ts`를 `lib/server/ax-server-logger.ts`로 복사하고 `next build` 뒤 `.next/standalone`의 `server.js`를 `NEXT_RUNTIME` 없이 띄워
`서버 시작` 줄 · 오류 줄 · trace 칸 · 가리기를 본다. `next start`는 실행 중에 `NEXT_RUNTIME`을 채워 standalone과 다르다.
