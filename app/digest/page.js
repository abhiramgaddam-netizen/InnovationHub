"use client";
import { useEffect, useState } from "react";
import { useHub, useSection } from "@/components/HubProvider";
import { ago } from "@/components/util";

// the little bit of Markdown the digest uses: headings, bullets, **bold**, [links](url)
const inline = (s) => s.split(/(\*\*.+?\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g).map((part, i) => {
  const bold = part.match(/^\*\*(.+)\*\*$/);
  if (bold) return <b key={i}>{inline(bold[1])}</b>;
  const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
  return link ? <a key={i} href={link[2]} target="_blank" rel="noopener">{link[1]}</a> : part;
});
function markdown(src) {
  const out = [];
  let list = [];
  const flush = () => { if (list.length) out.push(<ul key={out.length}>{list}</ul>); list = []; };
  for (const line of src.split("\n")) {
    const li = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
    if (li) { list.push(<li key={list.length}>{inline(li[1])}</li>); continue; }
    flush();
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) out.push(h[1].length <= 2 ? <h2 key={out.length}>{inline(h[2])}</h2> : <h3 key={out.length}>{inline(h[2])}</h3>);
    else if (line.trim()) out.push(<p key={out.length}>{inline(line)}</p>);
  }
  flush();
  return out;
}

export default function Digest() {
  const { api, cfg, me, toast, setAuthMode } = useHub();
  const [brief, setBrief] = useState(null);
  const [llm, setLlm] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [ctx, setCtx] = useState("");
  useEffect(() => {
    setCtx(localStorage.getItem("hub-ctx") || "");
    fetch("/api/llm").then((r) => r.json()).then(setLlm).catch(() => {});
    fetch("/api/briefing").then((r) => r.json()).then(setBrief).catch(() => {});
  }, []);
  if (!useSection("digest")) return null;

  async function generate() {
    if (cfg.enabled && !me) return setAuthMode("signin");
    localStorage.setItem("hub-ctx", ctx);
    setBusy(true);
    try { setBrief(await api("/api/briefing", { method: "POST", body: { context: ctx } })); }
    catch (e) { toast(e.message || "Couldn't generate the digest.", 6000); }
    finally { setBusy(false); }
  }

  return (
    <div className="wrap narrow">
      <div className="page-h"><h1>Weekly Digest</h1><p>An AI model reads every story and writes a one-page summary for the company.{" "}
        {llm !== undefined && (llm ? <span className="llm-on">● Using {llm.label} · {llm.model}</span> : <span className="llm-off">(No AI model connected yet, so a simple auto-summary is used.)</span>)}</p></div>
      <div className="brief-bar">
        <input className="search grow" placeholder="Optional: describe our company, e.g. IT services, cloud & security" value={ctx} onChange={(e) => setCtx(e.target.value)} />
        <button className="btn primary" onClick={generate} disabled={busy}>✨ Generate</button>
        <button className="btn ghost" onClick={() => brief && navigator.clipboard.writeText(brief.markdown).then(() => toast("Copied ✓"))}>Copy</button>
      </div>
      <article className="brief">
        {busy ? <div className="loading"><div className="spinner" />Reading this week&apos;s stories and writing the digest…</div>
          : brief?.markdown ? <>{markdown(brief.markdown)}<div className="by">Written by {brief.generatedBy === "heuristic" ? "AI Hub auto-summary" : brief.generatedBy} · {ago(brief.generatedAt)}{brief.note && <><br />{brief.note}</>}</div></>
          : <p className="muted">No digest yet. Click <b>Generate</b>.</p>}
      </article>
    </div>
  );
}
