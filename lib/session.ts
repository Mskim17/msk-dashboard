// 로그인 쿠키: "처음 로그인한 시각(ms).만료시각(ms).HMAC".
// 연장해도 처음 로그인 시각은 그대로 두어, 180일이 지나면 연장과 상관없이 다시 로그인해야 한다.
// 서명 키는 SESSION_SECRET과 DASHBOARD_PASSWORD를 함께 쓴다: 비밀번호를 바꾸면 기존 로그인이 모두 풀린다.
// 둘 중 하나라도 없으면 아무도 로그인할 수 없다.
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "msk_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30일(초)
export const SESSION_ABSOLUTE_MAX = 60 * 60 * 24 * 180; // 처음 로그인부터 180일(초)이면 끝
export const SESSION_RENEW_AFTER = 60 * 60 * 24 * 1; // 하루 넘게 지난 쿠키는 쓸 때마다 새로 발급(쓰면 계속 유지)
export const MIN_PASSWORD_LENGTH = 12; // 대입 횟수 제한 저장소가 없으니 비밀번호 길이로 막는다

export interface SessionKeys {
  secret?: string;
  password?: string;
}

export function sessionKeys(): SessionKeys {
  // 대시보드에 붙여 넣다 따라 들어간 줄바꿈 · 공백은 버린다
  return { secret: process.env.SESSION_SECRET?.trim(), password: process.env.DASHBOARD_PASSWORD?.trim() };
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

export interface Session {
  issuedAt: number;
  expires: number;
}

/** issuedAt을 주면 연장(처음 로그인 시각 유지), 안 주면 새 로그인 */
export function createSession(keys: SessionKeys, now = Date.now(), issuedAt = now) {
  const key = usable(keys);
  if (!key) throw new Error("로그인 설정이 없습니다");
  const expires = Math.min(now + SESSION_MAX_AGE * 1000, issuedAt + SESSION_ABSOLUTE_MAX * 1000);
  const payload = `${issuedAt}.${expires}`;
  return `${payload}.${sign(payload, key)}`;
}

export function verifySession(token: string | undefined, keys: SessionKeys, now = Date.now()): Session | null {
  const key = usable(keys);
  if (!token || !key) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) return null;
  const [iat, exp, mac] = parts;
  if (!safeEqual(mac, sign(`${iat}.${exp}`, key))) return null;
  const session = { issuedAt: Number(iat), expires: Number(exp) };
  if (session.expires < now || now - session.issuedAt > SESSION_ABSOLUTE_MAX * 1000) return null;
  return session;
}

export function shouldRenew({ issuedAt, expires }: Session, now = Date.now()) {
  const cap = issuedAt + SESSION_ABSOLUTE_MAX * 1000;
  return expires < cap && expires - now < (SESSION_MAX_AGE - SESSION_RENEW_AFTER) * 1000;
}

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE,
};
