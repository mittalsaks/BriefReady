"use client";
import { useEffect, useState } from "react";
import GoogleButton from "./google";
import { CLIENT_ID, googleToken, loadGoogle, sendGmail } from "../lib/gmail";
import Fx, { Confetti, Mic } from "./fx";
import Preview from "./preview";
import type { Item, Result, Status } from "../lib/engine";

const EXAMPLE = "Need a modern site for my bakery, show our cakes, ASAP. Single page is fine, also add a contact page. No online payment. Make it feel like home";
const SAMPLES = [
  ["Hinglish message", "Bhai ek salon website chahiye jaldi, booking ka option ho, payment nahi chahiye. Photos we will send"],
  ["Contradicting message", "Make a one page portfolio site, also add an about page and a services page in blue theme. Budget 8000"],
];
const VAGUE = /\b(modern|simple|clean|nice|good|attractive|beautiful|professional|premium|cool|asap|quickly|soon|urgent|jaldi|fast|something|etc|maybe)\b/gi;
const vague = (s: string) => s.split(VAGUE).map((p, n) => n % 2 ? <em key={n} title="Vague word">{p}</em> : p);
type Point = { label: string; quote: string; question: string };
type Saved = { at: number; sent: string; data: Result };
const STATUSES: Status[] = ["Confirmed", "Unclear", "Missing", "Not included"];
const STEPS = ["Paste message", "Fill the gaps", "Send & get brief"];
const rank = { High: 0, Medium: 1, Low: 2 };

export default function Home() {
  const [step, setStep] = useState(1), [skip, setSkip] = useState(0), [typed, setTyped] = useState("");
  const [text, setText] = useState(""), [sent, setSent] = useState("");
  const [data, setData] = useState<Result | null>(null), [draft, setDraft] = useState<string | null>(null);
  const [ai, setAi] = useState<Point[]>([]), [saved, setSaved] = useState<Saved[]>([]);
  const [client, setClient] = useState(""), [owner, setOwner] = useState(""), [credential, setCredential] = useState("");
  const [share, setShare] = useState<{ token: string; link: string; emailed: boolean } | null>(null);
  const [note, setNote] = useState(""), [busy, setBusy] = useState(false);

  useEffect(loadGoogle, []);
  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem("briefs") || "[]"));
      const p = JSON.parse(localStorage.getItem("pending") || "null");
      if (p) { setShare(p.share); setData(p.data); setSent(p.sent); setText(p.sent); setStep(3); }
    } catch {}
  }, []);
  useEffect(() => {
    if (!share) return;
    const timer = setInterval(async () => {
      const j = await fetch(`/api/share/${share.token}`).then(r => r.json()).catch(() => null);
      if (!j?.answers) return;
      clearInterval(timer);
      setData(d => d && { ...d, items: d.items.map(i => j.answers[i.id] ? { ...i, value: j.answers[i.id], status: "Confirmed", source: "client" } : i) });
      setDraft(null); setShare(null); setStep(3); setNote("🎉 Your client replied. The brief is updated.");
      try { localStorage.removeItem("pending"); } catch {}
    }, 5000);
    return () => clearInterval(timer);
  }, [share]);

  const store = (list: Saved[]) => { setSaved(list); try { localStorage.setItem("briefs", JSON.stringify(list)); } catch {} };
  const patch = (id: string, p: Partial<Item>) => { setData(d => d && { ...d, items: d.items.map(i => i.id === id ? { ...i, ...p } : i) }); setDraft(null); };
  const open = (d: Result, s: string) => { setData(d); setSent(s); setText(s); setDraft(null); setAi([]); setShare(null); setSkip(0); setTyped(""); setStep(2); };

  async function run(input: string) {
    setBusy(true); setNote("");
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: input }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      open(json, input.trim());
    } catch (e) { setNote(e instanceof Error ? e.message : "Could not read the request. Try again."); }
    setBusy(false);
  }

  const items = data?.items ?? [];
  const gaps = items.filter(i => i.status === "Unclear" || i.status === "Missing").sort((a, b) => rank[a.priority] - rank[b.priority]);
  const settled = items.length - gaps.length;
  const cur = gaps.length ? gaps[skip % gaps.length] : null;
  const answer = (v: string) => { if (cur) { patch(cur.id, { value: v, status: "Confirmed", source: "you" }); setTyped(""); } };
  const questions = gaps.slice(0, 5);
  const line = (i: Item) => `- ${i.label}: ${i.value || "To be confirmed"}${i.source === "you" ? " (entered by you)" : i.source === "client" ? " (answered by client)" : ""}`;
  const section = (title: string, list: string[]) => `${title}\n${list.join("\n") || "- None"}`;
  const brief = [
    "PROJECT BRIEF",
    section("Confirmed", items.filter(i => i.status === "Confirmed").map(line)),
    section("To be confirmed", gaps.map(i => `- ${i.label}: To be confirmed${i.quote ? ` (request says "${i.quote}")` : ""}`)),
    section("Not included", items.filter(i => i.status === "Not included").map(line)),
    section("Deliverables checklist", items.filter(i => i.status === "Confirmed").map(i => `[ ] ${i.label}: ${i.value}`)),
    section("Needs review", (data?.review ?? []).map(r => `- "${r}"`)),
    `Original request\n"${sent}"`,
  ].join("\n\n");
  const message = "Hi! Before I start, please confirm:\n\n" + questions.map((q, n) => `${n + 1}. ${q.question} (${q.options.join(" / ")})`).join("\n");

  async function copy(s: string, what: string) {
    try { await navigator.clipboard.writeText(s); setNote(`${what} copied`); } catch { setNote("Copy failed. Select the text and copy it manually."); }
  }
  async function download() {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const clean = (draft ?? brief).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/₹/g, "Rs ").replace(/[^\x00-\xFF]/g, "?");
    doc.setFontSize(11);
    let y = 50;
    for (const row of doc.splitTextToSize(clean, 500)) {
      if (y > 790) { doc.addPage(); y = 50; }
      doc.text(row, 48, y);
      y += 16;
    }
    doc.save("brief.pdf");
  }
  async function askAi() {
    setBusy(true); setNote("Asking AI…");
    try {
      const res = await fetch("/api/suggest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: sent }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setAi(json.points); setNote(`AI found ${json.points.length} points with real quotes. ${json.rejected} rejected.`);
    } catch (e) { setNote(e instanceof Error ? e.message : "AI check failed."); }
    setBusy(false);
  }
  function addPoint(p: Point) {
    setData(d => d && { ...d, items: [...d.items, { id: `ai-${Date.now()}`, label: p.label, status: "Unclear", value: "", quote: p.quote, source: "request", priority: "Medium", question: p.question, options: [] }] });
    setAi(a => a.filter(x => x !== p)); setDraft(null);
  }
  async function sendForm(viaGmail = false) {
    setBusy(true); setNote("Creating the form…");
    try {
      const gmail = viaGmail ? await googleToken() : "";
      const qs = gaps.map(({ id, label, question, options }) => ({ id, label, question, options }));
      const res = await fetch("/api/share", { method: "POST", body: JSON.stringify({ questions: qs, client, owner, credential, skipMail: viaGmail }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setShare(json);
      if (gmail) { await sendGmail(gmail, client, "A few details needed for your website", `Hello,\n\nBefore work starts, please answer a few short questions:\n${json.link}\n\nThe link works for 7 days.`); json.emailed = true; }
      setNote(json.emailed ? "✅ Email sent to your client." : "Form ready, but email was not sent. Copy the link below.");
      try { localStorage.setItem("pending", JSON.stringify({ share: json, data, sent })); } catch {}
    } catch (e) { setNote(e instanceof Error ? e.message : "Could not create the form."); }
    setBusy(false);
  }

  return (<>
    <div className="sky" aria-hidden><div className="floor" /><i /><i /><i /><i /><i /><i /><i /><i /></div>
    <main>
      <Fx busy={busy} />{data && step > 1 && !gaps.length && <Confetti />}
      <header>
        <div><h1>BriefReady</h1><p>Turn a confusing client message into a clear project plan in 3 steps.</p></div>
        <div className="cube" aria-hidden>{["?", "✓", "…", "?", "✓", "…"].map((c, n) => <b key={n}>{c}</b>)}</div>
      </header>
      <nav className="steps">{STEPS.map((s, n) =>
        <button key={s} className={step === n + 1 ? "main" : ""} disabled={n > 0 && !data} onClick={() => setStep(n + 1)}>{n + 1}. {s}</button>)}
      </nav>
      <p role="status" className="note">{note}</p>

      {step === 1 && <section className="panel pop">
        <label htmlFor="req" className="ask">What did your client send you?</label>
        <textarea id="req" rows={6} maxLength={5000} value={text} onChange={e => setText(e.target.value)} placeholder="Paste their WhatsApp message or email here…" />
        <div className="row">
          <button className="main" disabled={busy || !text.trim()} onClick={() => run(text)}>{busy ? "Reading…" : "Find what’s missing →"}</button>
          <Mic onText={t => setText(v => (v ? v + " " : "") + t)} />
          <button disabled={busy} onClick={() => run(EXAMPLE)}>Try an example</button>
          {SAMPLES.map(([name, s]) => <button key={name} disabled={busy} className="chip" onClick={() => run(s)}>{name}</button>)}
        </div>
        <small>Remove phone numbers and passwords before pasting.</small>
        {saved.length > 0 && <div className="row"><small>Saved:</small>
          {saved.map(b => <button key={b.at} className="chip" onClick={() => open(b.data, b.sent)}>{b.sent.slice(0, 28)}…</button>)}
          <button className="chip" onClick={() => store([])}>Delete all</button></div>}
      </section>}

      {data && step === 2 && <>
        <p><small>{settled} of {items.length} decisions are clear. If you know an answer, tap it. If not, skip and ask your client.</small></p>
        <div className="meter"><span style={{ width: `${items.length ? settled / items.length * 100 : 0}%` }} /></div>
        {data.conflicts.map(c => <p key={c} className="alert">⚠️ Contradiction: {c}</p>)}
        {cur ? <section key={cur.id} className="panel pop">
          <small>{cur.label} · {cur.priority} priority</small>
          <span className="ask">{cur.question}</span>
          <div className="choices">{cur.options.map(o => <button key={o} onClick={() => answer(o)}>{o}</button>)}</div>
          <input aria-label="Your own answer" value={typed} placeholder="Or type your own answer" onChange={e => setTyped(e.target.value)} />
          <div className="row">
            <button className="main" disabled={!typed.trim()} onClick={() => answer(typed.trim())}>Save answer</button>
            <button onClick={() => { setSkip(skip + 1); setTyped(""); }}>Skip →</button>
          </div>
        </section> : <section className="panel pop"><h2>🎉 Everything is clear!</h2></section>}

        <div className="site"><div className="bar">● ● ● Your website plan (tap a “?” box to answer it)</div>
          {items.map(i => { const n = gaps.indexOf(i); return <button key={i.id} className={`tile ${n < 0 ? "filled" : ""} ${cur?.id === i.id ? "now" : ""}`} onClick={() => { if (n >= 0) { setSkip(n); setTyped(""); } }}>
            <b>{i.label}</b><span>{n < 0 ? i.value || i.status : "?"}</span></button>; })}
        </div>
        <div className="row"><button className="main" onClick={() => setStep(3)}>Next: send & get brief →</button></div>

        <details className="panel"><summary>See your message and edit everything</summary>
          <blockquote>{vague(sent)}</blockquote>
          <div className="row"><button disabled={busy} onClick={askAi}>Check with AI</button><small>Optional. Sends the request text to Groq.</small></div>
          {ai.map(p => <div key={p.quote + p.label} className="row"><span><strong>{p.label}</strong> “{p.quote}”: {p.question}</span><button className="chip" onClick={() => addPoint(p)}>Add as Unclear</button></div>)}
          {items.map(i => <article key={i.id} className={`item ${i.status.split(" ")[0].toLowerCase()}`}>
            <div className="row"><strong>{i.label}</strong>
              <select aria-label={`${i.label} status`} value={i.status} onChange={e => patch(i.id, { status: e.target.value as Status, source: "you" })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></div>
            {i.quote && <small>“{i.quote}”</small>}
            <input aria-label={`${i.label} detail`} value={i.value} placeholder="To be confirmed" onChange={e => patch(i.id, { value: e.target.value, source: "you", status: e.target.value ? "Confirmed" : "Missing" })} />
          </article>)}
          {data.review.length > 0 && <><h2>Read these yourself</h2><ul>{data.review.map(r => <li key={r}>“{r}”</li>)}</ul></>}
        </details>
      </>}
      {data && step > 1 && <Preview items={items} sent={sent} />}
      {data && step === 3 && <>
        <section className="panel pop">
          <h2>Ask your client ({gaps.length} open)</h2>
          <label>Client’s email <small>(we send the questions here)</small>
            <input type="email" placeholder="client@example.com" value={client} onChange={e => setClient(e.target.value)} /></label>
          <GoogleButton onSignIn={(email, token) => { setOwner(email); setCredential(token); setNote(`Signed in as ${email}`); }} />
          <label>Your email <small>(we tell you here when they reply)</small>
            <input type="email" readOnly={!!credential} placeholder="you@example.com" value={owner} onChange={e => setOwner(e.target.value)} /></label>
          <div className="row">
            <button className="main" disabled={busy || !gaps.length || !client || !owner} onClick={() => sendForm()}>Send form to client</button>
            {CLIENT_ID && <button disabled={busy || !gaps.length || !client || !owner} onClick={() => sendForm(true)}>Send from my Gmail</button>}
            <button disabled={!questions.length} onClick={() => copy(message, "Message")}>Copy as WhatsApp message</button>
          </div>
          {share && <div className="row"><a href={share.link} target="_blank">Open client form</a>
            <button className="chip" onClick={() => copy(share.link, "Link")}>Copy link</button>
            <a href={`mailto:${client}?subject=${encodeURIComponent("A few details needed")}&body=${encodeURIComponent("Please answer these questions: " + share.link)}`}>Open in my mail app</a>
            <small>⏳ Waiting for the reply. Keep this page open or come back in this browser.</small></div>}
        </section>

        <section className="panel final">
          <h2>Your brief</h2>
          <pre className="print">{draft ?? brief}</pre>
          <textarea aria-label="Editable brief" rows={14} value={draft ?? brief} onChange={e => setDraft(e.target.value)} />
          <div className="row">
            <button className="main" onClick={() => copy(draft ?? brief, "Brief")}>Copy brief</button>
            <button onClick={download}>Download PDF</button>
            <button onClick={() => { store([{ at: Date.now(), sent, data }, ...saved].slice(0, 5)); setNote("Brief saved"); }}>Save in this browser</button>
            <button onClick={() => copy("Here is what I understood. Please reply \"yes\" or correct me:\n\n" + (items.filter(i => i.status === "Confirmed" || i.status === "Not included").map(i => `- ${i.label}: ${i.status === "Not included" ? "not included" : i.value}`).join("\n") || "- Nothing is confirmed yet"), "Confirmation message")}>Copy confirmation message</button>
          </div>
        </section>
      </>}
    </main>
    {note.endsWith("copied") && <div className="toast">{note}</div>}
  </>);
}