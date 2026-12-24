import { log } from "@/lib/server/log";

export const dynamic = "force-dynamic";

export function GET(): Response {
  log.warn("Route Handler 경고", { userMail: "LEAK-MAIL", callback: new URL("https://example.com/cb?token=LEAK-URL") });
  throw new Error("route 터짐");
}
