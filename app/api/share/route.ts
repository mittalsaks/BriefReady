import { randomBytes } from "node:crypto";
import { appUrl, create, isEmail, mail, type Question } from "../../../lib/share";
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const clean = (v: unknown, n: number) => String(v ?? "").replace(/(https?:\/\/|www\.)\S+/gi, "").slice(0, n);
  const questions: Question[] = (Array.isArray(b?.questions) ? b.questions : []).slice(0, 8).map((q: Question) => ({
    id: clean(q?.id, 40), label: clean(q?.label, 60), question: clean(q?.question, 200), options: (Array.isArray(q?.options) ? q.options : []).slice(0, 4).map(o => clean(o, 60)),
  }));
  let owner: unknown = b?.owner;
  if (b?.credential) {
    // Signed in with Google: trust only the email Google confirms.
    const info = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(b.credential))}`).then(r => r.ok ? r.json() : null).catch(() => null);
    if (!info || info.aud !== process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || info.email_verified !== "true") return Response.json({ error: "Google sign-in expired. Sign in again." }, { status: 401 });
    owner = info.email;
  }
  if (!questions.length || !isEmail(b?.client) || !isEmail(owner)) return Response.json({ error: "Enter a valid client email and your email." }, { status: 400 });
  const token = randomBytes(24).toString("base64url");
  try { await create({ token, questions, owner, answers: null, expires: new Date(Date.now() + 7 * 86400000) }); }
  catch { return Response.json({ error: "Could not save the form. Check the database connection." }, { status: 502 }); }
  const link = `${appUrl(req)}/answer/${token}`;
  const emailed = !b.skipMail && await mail(b.client, "A few details needed for your website", `Hello,\n\nBefore work starts, please answer a few short questions:\n${link}\n\nThe link works for 7 days.`, owner);
  return Response.json({ token, link, emailed });
}