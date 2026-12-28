// 집 라즈베리파이(mskhouse-server)로 요청을 넘긴다. 토큰은 Vercel 서버에만 있고 브라우저로 가지 않는다.
import "server-only";

export async function house(path: string, init?: RequestInit) {
  const base = process.env.MSKHOUSE_URL?.trim();
  const token = process.env.MSKHOUSE_TOKEN?.trim();
  if (!base || !token) {
    return Response.json({ error: "서버에 MSKHOUSE_URL · MSKHOUSE_TOKEN이 없습니다" }, { status: 500 });
  }
  try {
    const res = await fetch(new URL(path, base), {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
      headers: { ...init?.headers, Authorization: `Bearer ${token}` },
    });
    const body = await res.text();
    return new Response(body, {
      status: res.status,
      headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
  } catch {
    return Response.json({ error: "집 서버에 연결할 수 없습니다" }, { status: 502 });
  }
}
