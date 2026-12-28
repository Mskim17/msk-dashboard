// 로그인 쿠키: "만료시각(ms).HMAC".
// 서명 키는 SESSION_SECRET과 DASHBOARD_PASSWORD를 함께 쓴다: 비밀번호를 바꾸면 기존 로그인이 모두 풀린다.
// 둘 중 하나라도 없으면 아무도 로그인할 수 없다.
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "msk_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30일(초)
export const SESSION_RENEW_AFTER = 60 * 60 * 24 * 1; // 하루 넘게 지난 쿠키는 쓸 때마다 새로 발급(쓰면 계속 유지)
export const MIN_PASSWORD_LENGTH = 12; // 대입 횟수 제한 저장소가 없으니 비밀번호 길이로 막는다

export interface SessionKeys {
  secret?: string;
  password?: string;
}

export function sessionKeys(): SessionKeys {
  return { secret: process.env.SESSION_SECRET, password: process.env.DASHBOARD_PASSWORD };
}

function usable({ secret, password }: SessionKeys): string | null {
  if (!secret || !password || password.length < MIN_PASSWORD_LENGTH) return null;
  return createHmac("sha256", secret).update(`password:${password}`).digest("hex");
}

function sign(value: string, key: string) {
  return createHmac("sha256", key).update(value).digest("base64url");
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function loginConfigured(keys: SessionKeys) {
  return usable(keys) !== null;
}

export function createSession(keys: SessionKeys, now = Date.now()) {
  const key = usable(keys);
  if (!key) throw new Error("로그인 설정이 없습니다");
  const expires = String(now + SESSION_MAX_AGE * 1000);
  return `${expires}.${sign(expires, key)}`;
}

/** 유효하면 만료시각(ms), 아니면 null */
export function verifySession(token: string | undefined, keys: SessionKeys, now = Date.now()): number | null {
  const key = usable(keys);
  if (!token || !key) return null;
  const [expires, mac] = token.split(".");
  if (!expires || !mac || !/^\d+$/.test(expires)) return null;
  const exp = Number(expires);
  if (exp < now || !safeEqual(mac, sign(expires, key))) return null;
  return exp;
}

export function shouldRenew(expires: number, now = Date.now()) {
  return expires - now < (SESSION_MAX_AGE - SESSION_RENEW_AFTER) * 1000;
}

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE,
};
