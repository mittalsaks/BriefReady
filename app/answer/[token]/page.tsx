"use client";
import { use, useEffect, useState } from "react";
import type { Question } from "../../../lib/share";

export default function Answer({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [qs, setQs] = useState<Question[]>([]), [a, setA] = useState<Record<string, string>>({});
  const [i, setI] = useState(0), [note, setNote] = useState("Loading…");
  const [done, setDone] = useState(false), [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/share/${token}`).then(r => r.json()).then(j => {
      if (j.error) return setNote(j.error);
      setQs(j.questions); setDone(!!j.answers); setNote("");
    }).catch(() => setNote("Could not load. Refresh the page."));
  }, [token]);

  async function send() {
    setBusy(true);
    const r = await fetch(`/api/share/${token}`, { method: "POST", body: JSON.stringify({ answers: a }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (r?.ok) { setDone(true); setNote(""); } else setNote(j?.error ?? "Could not send. Try again.");
    setBusy(false);
  }

  const q = qs[i], last = i === qs.length - 1;

  return <><div className="sky" aria-hidden><div className="floor" /></div><main>
    <h2>Let’s plan your website</h2>
    <p role="status" className="note">{note}</p>
    {done ? <section className="panel pop"><h2>🎉 All done!</h2><p>Your answers have been sent. You can close this page.</p></section> : q && <>
      <p><small>Question {i + 1} of {qs.length}. Not sure? Just skip it.</small></p>
      <div className="meter"><span style={{ width: `${((i + 1) / qs.length) * 100}%` }} /></div>

      <section key={q.id} className="panel pop">
        <label htmlFor={q.id} className="ask">{q.question}</label>
        <div className="choices">{q.options.map(o =>
          <button key={o} className={a[q.id] === o ? "main" : ""} onClick={() => setA({ ...a, [q.id]: o })}>{o}</button>)}
        </div>
        <input id={q.id} value={a[q.id] ?? ""} maxLength={500} placeholder="Or type your own answer" onChange={e => setA({ ...a, [q.id]: e.target.value })} />
        <div className="row">
          {i > 0 && <button onClick={() => setI(i - 1)}>← Back</button>}
          {!last && <button className="main" onClick={() => setI(i + 1)}>{a[q.id] ? "Next →" : "Skip →"}</button>}
          {last && <button className="main" disabled={busy || !Object.values(a).some(Boolean)} onClick={send}>{busy ? "Sending…" : "Send my answers ✓"}</button>}
        </div>
      </section>

      <h2>Your website is taking shape</h2>
      <div className="site">
        <div className="bar">● ● ●</div>
        {qs.map((x, n) => <button key={x.id} className={`tile ${a[x.id] ? "filled" : ""} ${n === i ? "now" : ""}`} onClick={() => setI(n)}>
          <b>{x.label}</b><span>{a[x.id] || "?"}</span>
        </button>)}
      </div>
    </>}
  </main></>;
}