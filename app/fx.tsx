"use client";
import { useEffect, useState } from "react";

export default function Fx({ busy }: { busy: boolean }) {
  const [intro, setIntro] = useState(true), [light, setLight] = useState(false);
  useEffect(() => {
    try { setLight(localStorage.getItem("theme") === "light"); } catch {}
    const t = setTimeout(() => setIntro(false), 1400);
    const move = (e: PointerEvent) => {
      document.documentElement.style.setProperty("--mx", `${e.clientX}px`);
      document.documentElement.style.setProperty("--my", `${e.clientY}px`);
    };
    addEventListener("pointermove", move);
    return () => { clearTimeout(t); removeEventListener("pointermove", move); };
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = light ? "light" : "dark"; }, [light]);
  const toggle = () => { setLight(!light); try { localStorage.setItem("theme", light ? "dark" : "light"); } catch {} };

  return <>
    <div className="glow" aria-hidden />
    <button className="theme" onClick={toggle} aria-label="Change theme">{light ? "🌙" : "☀️"}</button>
    {(intro || busy) && <div className="loader" role="status">
      <div className="cube" aria-hidden>{["B", "R", "?", "✓", "B", "R"].map((c, n) => <b key={n}>{c}</b>)}</div>
      <p>{intro ? "BriefReady" : "Working on it…"}</p>
    </div>}
  </>;
}

export function Confetti() {
  return <div className="confetti" aria-hidden>{Array.from({ length: 40 }, (_, n) =>
    <s key={n} style={{ left: `${(n * 37) % 100}%`, animationDelay: `${(n % 10) / 8}s`, background: `hsl(${n * 47},90%,60%)` }} />)}</div>;
}

type Rec = { lang: string; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; onerror: () => void; start(): void };
export function Mic({ onText }: { onText: (t: string) => void }) {
  const [on, setOn] = useState(false);
  function start() {
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const R = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!R) return alert("Voice typing works in Chrome.");
    const r = new R();
    r.lang = "en-IN";
    r.onresult = e => onText(e.results[0][0].transcript);
    r.onend = r.onerror = () => setOn(false);
    setOn(true); r.start();
  }
  return <button disabled={on} onClick={start}>{on ? "🔴 Listening…" : "🎤 Speak"}</button>;
}