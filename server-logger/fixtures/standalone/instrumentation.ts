import type { Instrumentation } from "next";
import { createInstrumentation } from "@/lib/server/log";

// 받는 저장소의 instrumentation.ts와 같은 모양 (server-logger/README.md 쓰는 법)
const instrumentation = createInstrumentation();
export const register = instrumentation.register;
export const onRequestError: Instrumentation.onRequestError = instrumentation.onRequestError;
