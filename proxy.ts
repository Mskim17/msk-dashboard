// 로그인하지 않으면 화면은 /login으로, API는 401로 막는다. 쓰고 있는 로그인은 하루마다 30일로 늘리되, 처음 로그인부터 180일이면 끝난다.
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, cookieOptions, createSession, sessionKeys, shouldRenew, verifySession } from "@/lib/session";

export function proxy(request: NextRequest) {
  const keys = sessionKeys();
  const session = verifySession(request.cookies.get(SESSION_COOKIE)?.value, keys);
  const isApi = request.nextUrl.pathname.startsWith("/api/");

  // 다른 사이트에서 보낸 제어 요청 차단(쿠키가 SameSite=Lax라 한 번 더 막는 것)
  if (isApi && request.method !== "GET") {
    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  }
  if (session) {
    const res = NextResponse.next();
    if (shouldRenew(session)) {
      res.cookies.set(SESSION_COOKIE, createSession(keys, Date.now(), session.issuedAt), cookieOptions);
    }
    return res;
  }
  if (isApi) return NextResponse.json({ error: "로그인이 필요합니다" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // 로그인 화면 · 로그인 API · 정적 파일 · 웹앱 파일(manifest · 서비스 워커 · 아이콘)은 그냥 통과.
  // manifest는 브라우저가 쿠키 없이 받아 가므로 막으면 홈 화면 추가가 깨진다.
  matcher: ["/((?!login|api/login|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/|apple-icon).*)"],
};
