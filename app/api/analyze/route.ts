import { analyze } from "../../../lib/engine";
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 5000) return Response.json({ error: "Paste a request of 1 to 5,000 characters." }, { status: 400 });
  return Response.json(analyze(text));
}
