import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_MAX_AGE, createSession, safeEqual } from "@/lib/session";

export async function POST(request: Request) {
  const password = process.env.DASHBOARD_PASSWORD;
  const secret = process.env.SESSION_SECRET;
  if (!password || !secret) {
    return NextResponse.json({ error: "서버에 로그인 설정이 없습니다" }, { status: 500 });
  }
  const body = await request.json().catch(() => null);
  const given = typeof body?.password === "string" ? body.password : "";
  if (!safeEqual(given, password)) {
    await new Promise((r) => setTimeout(r, 800)); // 대입 공격을 조금이라도 느리게
    return NextResponse.json({ error: "비밀번호가 맞지 않습니다" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, createSession(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
