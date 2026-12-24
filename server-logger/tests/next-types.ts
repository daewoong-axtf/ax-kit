// 타입만 확인한다(pnpm typecheck의 tsconfig.fe.json). 실행하지 않는다.
// 받는 저장소의 instrumentation.ts와 같은 모양으로 써서 Next.js 16 타입(Instrumentation.onRequestError)에 맞는지 본다
import type { Instrumentation } from "next";
import { createInstrumentation, createServerLogger, DEFAULT_SECRET_KEY } from "../src/log";

const instrumentation = createInstrumentation();

export const register = instrumentation.register;
export const onRequestError: Instrumentation.onRequestError = instrumentation.onRequestError;

// 가리는 칸을 바꾼 앱
const custom = createInstrumentation({
  logger: createServerLogger({ secretKeys: new RegExp(`${DEFAULT_SECRET_KEY.source}|phone`, "i") }),
});
// Next.js가 instrumentation 모듈에서 읽는 모양: register?(): void | Promise<void>, onRequestError?: Instrumentation.onRequestError
export const customModule: { register(): void | Promise<void>; onRequestError: Instrumentation.onRequestError } = custom;
