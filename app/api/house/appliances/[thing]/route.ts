import { house } from "@/lib/house";

const THINGS = new Set(["vacuum", "projector", "speaker", "dehumidifier"]);

export async function POST(request: Request, { params }: { params: Promise<{ thing: string }> }) {
  const { thing } = await params;
  if (!THINGS.has(thing)) return Response.json({ error: "그런 가전이 없습니다" }, { status: 404 });
  const body = await request.text();
  if (body.length > 1024) return Response.json({ error: "요청이 너무 큽니다" }, { status: 413 });
  return house(`/api/appliances/${thing}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}
