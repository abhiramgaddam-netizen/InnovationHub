"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useHub, useSection } from "@/components/HubProvider";
import { Pills, ToolCard } from "@/components/cards";
import { fmtN, personalTools, safeUrl } from "@/components/util";

const KINDS = [["all", "All"], ["curated", "⭐ Curated"], ["colleagues", "🚀 By colleagues"], ["repo", "📦 Repos"], ["agent", "🤖 Agents"], ["app", "🧩 Apps"]];

export default function Tools() {
  const router = useRouter();
  const { role, roleName, me, cfg, comm, allTools, data } = useHub();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [showHidden, setShowHidden] = useState(false);
  if (!useSection("tools")) return null;

  let list = q
    ? allTools.filter((t) => `${t.name} ${t.description} ${t.tags.join(" ")} ${t.owner || ""}`.toLowerCase().includes(q.toLowerCase()))
    : personalTools({ all: allTools, role, interests: me?.interests, prefs: comm.prefs, showHidden });
  if (kind === "colleagues") list = list.filter((t) => t.kind !== "curated");
  else if (kind !== "all") list = list.filter((t) => t.kind === kind);
  const hiddenN = allTools.filter((t) => comm.prefs[t.id] === "hidden").length;
  const trend = (role === "dev" || role === "all") && data;

  return (
    <div className="wrap">
      <div className="page-h"><h1>AI Tools</h1><p>Hand-picked AI tools for <b>{roleName}</b>. Most have a free plan, so you can start today.</p></div>
      <div className="toolbar">
        <div className="pills">
          {cfg.enabled && <Pills options={KINDS} value={kind} onChange={(k) => { setKind(k); setShowHidden(false); }} />}
          {cfg.enabled && hiddenN > 0 && <button className={`pill ${showHidden ? "on" : ""}`} title="Tools you chose to hide" onClick={() => { setShowHidden(!showHidden); setKind("all"); }}>🙈 Hidden ({hiddenN})</button>}
        </div>
        <input className="search" placeholder="Search tools, tags or people…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="grid g3">
        {list.length ? list.map((t) => <ToolCard key={t.id} t={t} />)
          : <p className="empty">{kind === "all" ? "No tools match." : <>Nothing here yet. <button className="link" onClick={() => router.push("/share")}>Share the first one →</button></>}</p>}
      </div>

      {trend && <div>
        <div className="sec-h"><h2>🔥 Trending this week</h2><span className="note">Updated live from Hugging Face and GitHub</span></div>
        <div className="two">
          <div className="box"><h3>Open-source models</h3><ol className="rank">{data.models.slice(0, 8).map((m) => <li key={m.id}><div className="t"><a href={safeUrl(m.url)} target="_blank" rel="noopener">{m.name}</a><span>{m.org} · {m.task}</span></div><span className="m">♥ {fmtN(m.metric)}</span></li>)}</ol></div>
          <div className="box"><h3>New developer tools</h3><ol className="rank">{data.repos.slice(0, 8).map((r) => <li key={r.id}><div className="t"><a href={safeUrl(r.url)} target="_blank" rel="noopener">{r.name}</a><span>{r.summary || r.org}</span></div><span className="m">★ {fmtN(r.metric)}</span></li>)}</ol></div>
        </div>
      </div>}
    </div>
  );
}
