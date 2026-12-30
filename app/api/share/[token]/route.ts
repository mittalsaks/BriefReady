import { answer, appUrl, find, mail } from "../../../../lib/share";
type Ctx = { params: Promise<{ token: string }> };
const gone = () => Response.json({ error: "This link has expired or does not exist." }, { status: 404 });
export async function GET(_: Request, { params }: Ctx) {
  const s = await find((await params).token);
  return s ? Response.json({ questions: s.questions, answers: s.answers }) : gone();
}
export async function POST(req: Request, { params }: Ctx) {
  const s = await find((await params).token);
  if (!s) return gone();
  const b = await req.json().catch(() => null);
  const answers = Object.fromEntries(s.questions.map(q => [q.id, String(b?.answers?.[q.id] ?? "").trim().slice(0, 500)]).filter(([, v]) => v));
  if (!Object.keys(answers).length) return Response.json({ error: "Answer at least one question." }, { status: 400 });
  if (!(await answer(s.token, answers))) return Response.json({ error: "Answers were already sent." }, { status: 409 });
  await mail(s.owner, "Your client replied", `Your client answered the questions. Open BriefReady in the same browser to see the updated brief:\n${appUrl(req)}`);
  return Response.json({ ok: true });
}
