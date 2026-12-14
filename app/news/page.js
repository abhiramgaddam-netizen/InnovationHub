"use client";
import { useState } from "react";
import { useHub, useSection } from "@/components/HubProvider";
import { NewsCard } from "@/components/cards";

const CATS = ["Models", "Tools", "Research", "Business"];
const cat = (n) => (n.category === "Policy" ? "Business" : n.category);

export default function News() {
  const { roleNews, data, roleName } = useHub();
  const [picked, setPicked] = useState("All");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(12);
  if (!useSection("news")) return null;
  let list = picked === "All" ? roleNews : roleNews.filter((n) => cat(n) === picked);
  if (q) list = list.filter((n) => `${n.title} ${n.summary} ${n.source}`.toLowerCase().includes(q.toLowerCase()));
  const pick = (c) => { setPicked(c); setShown(12); };

  return (
    <div className="wrap">
      <div className="page-h"><h1>AI News</h1><p>Live from company blogs, tech news, research and the developer community. Showing what matters for <b>{roleName}</b>.</p></div>
      <div className="toolbar">
        <div className="pills">
          <button className={`pill ${picked === "All" ? "on" : ""}`} onClick={() => pick("All")}>All</button>
          {CATS.map((c) => <button key={c} className={`pill ${picked === c ? "on" : ""}`} onClick={() => pick(c)}><span className={`dot c-${c}`} />{c} <span style={{ opacity: 0.55 }}>{roleNews.filter((n) => cat(n) === c).length}</span></button>)}
        </div>
        <input className="search" placeholder="Search news…" value={q} onChange={(e) => { setQ(e.target.value); setShown(12); }} />
      </div>
      <div className="grid g3">{list.slice(0, shown).map((n) => <NewsCard key={n.id} n={n} />)}</div>
      {list.length > shown && <div className="center"><button className="btn ghost" onClick={() => setShown(shown + 12)}>Load more</button></div>}
      {data && !list.length && <p className="empty">No news matches.</p>}
    </div>
  );
}
