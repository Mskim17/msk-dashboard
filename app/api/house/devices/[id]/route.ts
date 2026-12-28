import { house } from "@/lib/house";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return Response.json({ error: "잘못된 기기 id" }, { status: 400 });
  const body = await request.text();
  return house(`/api/devices/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}
