import { MongoClient } from "mongodb";
export type Question = { id: string; label: string; question: string; options: string[] };
export type Share = { token: string; questions: Question[]; owner: string; answers: Record<string, string> | null; expires: Date };

const g = globalThis as unknown as { mem?: Map<string, Share>; db?: Promise<MongoClient>; sent?: number[] };
const mem = (g.mem ??= new Map());
async function col() {
  if (!process.env.MONGODB_URI) return null; // memory only: fine for local testing, lost on restart
  g.db ??= new MongoClient(process.env.MONGODB_URI).connect().catch(e => { g.db = undefined; throw e; });
  const c = (await g.db).db("briefready").collection<Share>("shares");
  await c.createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  return c;
}
export async function create(s: Share) { const c = await col(); if (c) await c.insertOne({ ...s }); else mem.set(s.token, s); }
export async function find(token: string) {
  const c = await col();
  const s = c ? await c.findOne({ token }) : mem.get(token);
  return s && s.expires > new Date() ? s : null;
}
export async function answer(token: string, answers: Record<string, string>) {
  const c = await col();
  if (c) return (await c.updateOne({ token, answers: null }, { $set: { answers } })).modifiedCount === 1;
  const s = mem.get(token); if (!s || s.answers) return false; s.answers = answers; return true;
}
export const appUrl = (req: Request) => process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || new URL(req.url).origin;
export const isEmail = (v: unknown): v is string => typeof v === "string" && v.length < 200 && /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v);

export async function mail(to: string, subject: string, textContent: string, replyTo?: string) {
  const { MAIL_URL: url, MAIL_SECRET: secret } = process.env;
  g.sent = (g.sent ?? []).filter(t => Date.now() - t < 3600000);
  if (!url || !secret || g.sent.length >= 20) return false;
  g.sent.push(Date.now());
  try {
    const res = await fetch(url, {
      method: "POST", signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ secret, to, subject, text: textContent, replyTo, name: replyTo ? `${replyTo} via BriefReady` : "BriefReady" }),
    });
      const reply = await res.text();
      console.log("MAIL:", res.status, reply.slice(0, 200));
      return res.ok && reply === "ok";
    } catch (e) { console.log("MAIL ERROR:", e); return false; }
}