"use client";
import { useState } from "react";
import { useHub } from "./HubProvider";
import { ago, favicon, fmtN, hue, safeUrl, KIND_ICON, KIND_LABEL } from "./util";

// an image that simply disappears (or shows a fallback) when it can't load
export function Img({ src, fallback = null, ...props }) {
  const [bad, setBad] = useState(null);
  return bad === src ? fallback : <img src={src} alt="" loading="lazy" onError={() => setBad(src)} {...props} />;
}
export const Logo = ({ url, fallback }) => <div className="tlogo"><Img src={favicon(url)} fallback={fallback} /></div>;
export const priceClass = (p = "") => {
  const s = p.toLowerCase();
  return s.includes("open") ? "p-open" : s.includes("paid") ? "p-paid" : s.includes("trial") || s.includes("credit") ? "p-trial" : "p-free";
};
const lvlClass = (l) => "l-" + (l.startsWith("All") ? "All" : l);
const ext = { target: "_blank", rel: "noopener" };

export function NewsCard({ n }) {
  const c = n.category === "Policy" ? "Business" : n.category;
  const h = hue(n.source);
  return (
    <a className="card reveal" href={safeUrl(n.url)} {...ext}>
      <div className="thumb" style={{ "--ph": `linear-gradient(135deg,hsl(${h} 70% 62%),hsl(${(h + 50) % 360} 75% 52%))` }}>
        <div className="ph"><Img src={favicon(n.url)} /></div>
        {n.image && <Img className="cover" src={safeUrl(n.image)} />}
        <span className={`chip c-${c}`}><span className="dot" />{c}</span>
      </div>
      <div className="body">
        <h3>{n.title}</h3>
        {n.summary && n.kind !== "hn" && <p>{n.summary}</p>}
        <div className="src"><Img src={favicon(n.url)} />{n.source} · {ago(n.date)}</div>
      </div>
    </a>
  );
}

export function CourseCard({ c }) {
  const { cfg, shareWith } = useHub();
  return (
    <div className="card course reveal" onClick={(e) => e.target.closest("a,button") || window.open(safeUrl(c.url), "_blank", "noopener")}>
      <div className="top-row"><Logo url={c.url} fallback="🎓" /><span className={`lvl ${lvlClass(c.level)}`}>{c.level}</span></div>
      <h3><a href={safeUrl(c.url)} {...ext}>{c.title}</a></h3>
      <span className="by">{c.by} · Free to learn</span>
      <p>{c.what}</p>
      {c.cert && <span className={`cert ${/^free/i.test(c.cert) ? "cert-free" : ""}`}>🎓 {c.cert}</span>}
      <div className="tfoot">
        {cfg.enabled && <button className="stat-btn" onClick={() => shareWith({ kind: "course", title: c.title, url: c.url })}>↗ Share with colleagues</button>}
        <a className="go" href={safeUrl(c.url)} {...ext}>Open ↗</a>
      </div>
    </div>
  );
}
export function CourseRow({ c }) {
  return (
    <a className="card course course-row reveal" href={safeUrl(c.url)} {...ext}>
      <Logo url={c.url} fallback="🎓" />
      <div className="t"><h3>{c.title}</h3><span className="by">{c.by}</span></div>
      <span className={`lvl ${lvlClass(c.level)}`}>{c.level}</span>
    </a>
  );
}

export function PromptCard({ p, featured = false }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(p.text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  return (
    <div className={`card prompt reveal ${featured ? "featured-prompt" : ""}`}>
      <div className="prompt-h"><h3>{p.title}</h3><button className={`copy ${copied ? "done" : ""}`} onClick={copy}>{copied ? "Copied ✓" : "Copy"}</button></div>
      <pre>{p.text.split(/(\[[^\]]+\])/).map((s, i) => (i % 2 ? <span className="ph" key={i}>{s}</span> : s))}</pre>
    </div>
  );
}

export function ToolCard({ t }) {
  const { cfg, comm, toggleLike, setPref, setDrawerId, recordView, shareTool } = useHub();
  const s = comm.stats[t.id] || {}, pref = comm.prefs[t.id];
  // clicking the card body opens details and comments (or the link when accounts are off)
  const open = (e) => {
    if (e.target.closest("a,button")) return;
    cfg.enabled ? setDrawerId(t.id) : window.open(safeUrl(t.url), "_blank", "noopener");
  };
  return (
    <div className={`card tool reveal ${pref === "pinned" ? "pinned" : ""}`} onClick={open}>
      <div className="tool-h">
        <Logo url={t.url} fallback={t.name[0]} />
        <div className="tname">
          <h3><a href={safeUrl(t.url)} {...ext} onClick={() => recordView(t.id)}>{t.name}</a></h3>
          {t.kind === "curated" ? <span className={`price ${priceClass(t.price)}`}>{t.price}</span> : <span className={`kind k-${t.kind}`}>{KIND_ICON[t.kind]} {KIND_LABEL[t.kind]}</span>}
        </div>
        {cfg.enabled && (
          <div className="tacts">
            {t.status !== "hidden" && <button className="ic" onClick={() => shareTool(t)} title="Share with colleagues" aria-label="Share with colleagues">📤</button>}
            <button className={`ic ${pref === "pinned" ? "on" : ""}`} onClick={() => setPref(t.id, "pinned")} title={pref === "pinned" ? "Unpin" : "Pin to the top of my list"}>📌</button>
            <button className="ic" onClick={() => setPref(t.id, "hidden")} title={pref === "hidden" ? "Show this tool again" : "Not for me: hide this tool"}>{pref === "hidden" ? "↩" : "✕"}</button>
          </div>
        )}
      </div>
      <p>{t.description}</p>
      {t.owner && <span className="byline">by <b>{t.owner}</b>{t.status === "hidden" && <> · <span className="warn">hidden by admin</span></>}</span>}
      <div className="tfoot">
        {cfg.enabled && <>
          <button className={`stat-btn ${comm.liked.has(t.id) ? "on" : ""}`} onClick={() => toggleLike(t.id)} title="Like">♥ {s.likes || 0}</button>
          <button className="stat-btn" onClick={() => setDrawerId(t.id)} title="Details and comments">💬 {s.comments || 0}</button>
          <span className="stat-btn plain" title="People who opened it (once a day each)">👁 {fmtN(s.views || 0)}</span>
        </>}
        <a className="go" href={safeUrl(t.url)} {...ext} onClick={() => recordView(t.id)}>Open ↗</a>
      </div>
    </div>
  );
}

export function OssCard({ p }) {
  const [owner, name] = p.repo.split("/");
  const meta = [p.language, p.license && p.license !== "NOASSERTION" ? p.license : "", p.pushed ? "updated " + ago(p.pushed) : ""].filter(Boolean);
  return (
    <a className="card oss reveal" href={safeUrl(p.url)} {...ext}>
      <div className="oss-h">
        <Img className="avatar" src={safeUrl(p.avatar || `https://github.com/${owner}.png?size=80`)} />
        <div className="t"><h3>{name}</h3><span>{owner}</span></div>
        {p.stars ? <span className="stars">★ {fmtN(p.stars)}</span> : null}
      </div>
      <span className="grp">{p.group}</span>
      <p>{p.use}</p>
      <div className="oss-meta">{meta.map((m) => <span key={m}>{m}</span>)}</div>
    </a>
  );
}

export const Chips = ({ type, name, options, checked }) => (
  <div className="chips">
    {options.map(([value, label]) => (
      <label className="chip-opt" key={value}><input type={type} name={name} value={value} defaultChecked={checked(value)} /><span>{label}</span></label>
    ))}
  </div>
);
export const Pills = ({ options, value, onChange }) => (
  <div className="pills">
    {options.map(([v, label]) => <button type="button" key={v} className={`pill ${value === v ? "on" : ""}`} onClick={() => onChange(v)}>{label}</button>)}
  </div>
);
