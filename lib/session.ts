// 로그인 쿠키: "만료시각(ms).HMAC". SESSION_SECRET이 없으면 아무도 로그인할 수 없다.
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "msk_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 180; // 180일(초)

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function createSession(secret: string, now = Date.now()) {
  const expires = String(now + SESSION_MAX_AGE * 1000);
  return `${expires}.${sign(expires, secret)}`;
}

export function verifySession(token: string | undefined, secret: string | undefined, now = Date.now()) {
  if (!token || !secret) return false;
  const [expires, mac] = token.split(".");
  if (!expires || !mac || !/^\d+$/.test(expires)) return false;
  if (Number(expires) < now) return false;
  return safeEqual(mac, sign(expires, secret));
}
