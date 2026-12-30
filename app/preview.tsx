"use client";
import { useState } from "react";
import type { Item } from "../lib/engine";

export default function Preview({ items, sent }: { items: Item[]; sent: string }) {
  const [rot, setRot] = useState({ x: 8, y: -18 }), [boom, setBoom] = useState(false);
  const get = (label: string) => items.find(i => i.label === label);
  const name = sent.match(/bakery|salon|gym|coaching|portfolio|restaurant|cafe|clinic|shop/i)?.[0] ?? "business";
  const dark = /dark/i.test(get("Design style")?.value ?? "");
  const layers = [
    { title: `✨ Your ${name}`, item: get("Website type") },
    { title: "🖼️ Gallery", item: get("Gallery") },
    { title: "💳 Online payment", item: get("Online payment") },
    { title: "📞 Contact", item: get("Contact option") },
  ].filter(l => l.item && l.item.status !== "Not included");

  return <section className="panel stage">
    <h2>Live 3D preview</h2>
    <div className="scene"
      onPointerMove={e => {
        const r = e.currentTarget.getBoundingClientRect();
        setRot({ x: (0.5 - (e.clientY - r.top) / r.height) * 30, y: ((e.clientX - r.left) / r.width - 0.5) * 50 });
      }}>
      <div className={`mock ${dark ? "night" : ""}`} style={{ transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)` }}>
        <div className="layer head" style={{ transform: `translateZ(${boom ? 120 : 0}px)` }}>● ● ● {name}.com</div>
        {layers.map((l, n) => <div key={l.title} className={`layer ${l.item!.status === "Confirmed" ? "" : "ghost"}`}
          style={{ transform: `translateZ(${boom ? 80 - n * 45 : 0}px)` }}>
          <b>{l.title}</b><small>{l.item!.status === "Confirmed" ? l.item!.value : "Not decided yet ?"}</small>
        </div>)}
      </div>
    </div>
    <button className="main" onClick={() => setBoom(!boom)}>{boom ? "Assemble 🧩" : "Explode 💥"}</button>
    <p><small>A rough sketch from the answers, not the final design.</small></p>
  </section>;
}