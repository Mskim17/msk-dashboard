import { house } from "@/lib/house";

// 웹 푸시: 공개키(GET key), 구독 · 해지 · 테스트(POST)
const POSTS = new Set(["subscribe", "unsubscribe", "test"]);

export async function GET(_request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "key") return Response.json({ error: "없는 주소입니다" }, { status: 404 });
  return house("/api/push/key");
}

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (!POSTS.has(action)) return Response.json({ error: "없는 주소입니다" }, { status: 404 });
  const body = await request.text();
  if (body.length > 4096) return Response.json({ error: "요청이 너무 큽니다" }, { status: 413 });
  return house(`/api/push/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body || "{}",
  });
}
