import { NextResponse } from "next/server";
import {
  MIN_PASSWORD_LENGTH,
  SESSION_COOKIE,
  cookieOptions,
  createSession,
  loginConfigured,
  safeEqual,
  sessionKeys,
} from "@/lib/session";

export async function POST(request: Request) {
  const keys = sessionKeys();
  if (!loginConfigured(keys)) {
    // 짧은 비밀번호는 대입 공격에 약하다(시도 횟수를 세는 저장소가 없다). 아예 로그인을 막는다.
    return NextResponse.json(
      { error: `서버 로그인 설정이 없습니다(DASHBOARD_PASSWORD ${MIN_PASSWORD_LENGTH}자 이상, SESSION_SECRET)` },
      { status: 500 },
    );
  }
  const body = await request.json().catch(() => null);
  const given = typeof body?.password === "string" ? body.password : "";
  if (!safeEqual(given, keys.password!)) {
    await new Promise((r) => setTimeout(r, 800)); // 대입 공격을 조금이라도 느리게
    return NextResponse.json({ error: "비밀번호가 맞지 않습니다" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, createSession(keys), cookieOptions);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
