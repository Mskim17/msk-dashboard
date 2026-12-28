// 로그인하지 않으면 화면은 /login으로, API는 401로 막는다.
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export function proxy(request: NextRequest) {
  const ok = verifySession(request.cookies.get(SESSION_COOKIE)?.value, process.env.SESSION_SECRET);
  const isApi = request.nextUrl.pathname.startsWith("/api/");

  // 다른 사이트에서 보낸 제어 요청 차단(쿠키가 SameSite=Lax라 한 번 더 막는 것)
  if (isApi && request.method !== "GET") {
    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  }
  if (ok) return NextResponse.next();
  if (isApi) return NextResponse.json({ error: "로그인이 필요합니다" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // 로그인 화면 · 로그인 API · 정적 파일은 그냥 통과
  matcher: ["/((?!login|api/login|_next/static|_next/image|favicon.ico).*)"],
};
