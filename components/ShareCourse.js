"use client";
// Send a course, tool or agent to one or more colleagues, as a notification and (when set up) by email.
import { useEffect, useState } from "react";
import { COURSES } from "@/lib/content";
import { useHub } from "./HubProvider";
import { Pills } from "./cards";
import { hue, initials, ROLE_LABEL } from "./util";

const KINDS = {
  course: { icon: "🎓", label: "Course", a: "a course", why: "Why this course?", info: "They get a notification, take the course and mark it as completed. Then you verify it." },
  tool: { icon: "🚀", label: "Tool", a: "a tool", why: "How could it help them?", info: "They get a notification with your message and the link." },
  agent: { icon: "🤖", label: "Agent", a: "an agent", why: "How could it help them?", info: "They get a notification with your message and the link." },
};

export default function ShareCourse() {
  const { sharing } = useHub();
  return sharing ? <Form item={sharing} /> : null;
}

function Form({ item }) {
  const { setSharing, setInboxTab, cfg, me, api, toast, allTools } = useHub();
  const [title, setTitle] = useState(item.title || "");
  const [url, setUrl] = useState(item.url || "");
  const [kind, setKind] = useState(item.kind || "course");
  const K = KINDS[kind];
  const choices = kind === "course" ? COURSES.map((c) => ({ title: c.title, url: c.url, by: c.by }))
    : allTools.filter((t) => (t.kind === "agent") === (kind === "agent")).map((t) => ({ title: t.name, url: t.url, by: t.owner }));
  const [people, setPeople] = useState(null);
  const [picked, setPicked] = useState(() => new Set());
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api("/api/people").then(setPeople).catch((e) => { setPeople([]); setErr(e.message); }); }, [api]);

  const shown = (people || []).filter((p) => `${p.name} ${p.email} ${p.dept} ${p.role === "all" ? "" : ROLE_LABEL[p.role]}`.toLowerCase().includes(q.trim().toLowerCase()));
  const allShown = shown.length > 0 && shown.every((p) => picked.has(p.id));
  const toggle = (ids, on) => setPicked((s) => { const n = new Set(s); ids.forEach((id) => (on ? n.add(id) : n.delete(id))); return n; });

  async function submit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    setErr("");
    if (!picked.size) return setErr("Pick at least one colleague.");
    setBusy(true);
    try {
      const r = await api("/api/shares", { method: "POST", body: { kind, title, url, message: fd.get("message"), due: fd.get("due"), email: fd.get("email") === "on", people: [...picked] } });
      setSharing(null);
      setInboxTab("sent");
      const who = `${r.people} colleague${r.people === 1 ? "" : "s"}`;
      toast(r.mailError ? `Shared with ${who}, but the email wasn't sent. ${r.mailError}` : `Shared with ${who}${r.emailed ? ` · ${r.emailed} emailed` : ""} ✓`, r.mailError ? 8000 : 3000);
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }

  return (
    <div className="modal">
      <form className="modal-card share-course" onSubmit={submit}>
        <button type="button" className="icon-btn close" onClick={() => setSharing(null)} title="Close">✕</button>
        <h2>{K.icon} Share {K.a}</h2>
        <p className="muted">{K.info}</p>
        {!item.url && <Pills options={Object.entries(KINDS).map(([id, k]) => [id, `${k.icon} ${k.label}`])} value={kind} onChange={(k) => { setKind(k); setTitle(""); setUrl(""); }} />}
        {!item.url && choices.length > 0 && <label>Pick {K.a}
          <select value={choices.some((c) => c.url === url) ? url : ""} onChange={(e) => { const c = choices.find((x) => x.url === e.target.value); setTitle(c?.title || ""); setUrl(c?.url || ""); }}>
            <option value="">Another one (type it below)</option>
            {choices.map((c, i) => <option key={i} value={c.url}>{c.title}{c.by ? ` · ${c.by}` : ""}</option>)}
          </select>
        </label>}
        <label>Name <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} required /></label>
        <label>Link <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} maxLength={300} placeholder="https://…" required /></label>

        <div className="lbl">Who is it for? {picked.size > 0 && <span className="picked-n">{picked.size} selected</span>}</div>
        <input className="people-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, email or department…" aria-label="Search colleagues" onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} />
        <div className="people">
          {people === null ? <div className="loading"><div className="spinner" />Loading colleagues…</div> : shown.length ? <>
            <label className="person all"><input type="checkbox" checked={allShown} onChange={() => toggle(shown.map((p) => p.id), !allShown)} /><span>Select all {q.trim() ? "matching" : ""} ({shown.length})</span></label>
            {shown.map((p) => (
              <label className="person" key={p.id}>
                <input type="checkbox" checked={picked.has(p.id)} onChange={(e) => toggle([p.id], e.target.checked)} />
                <span className="av" style={{ "--h": hue(p.name) }}>{initials(p.name)}</span>
                <span className="p-t"><b>{p.name}</b><span>{p.email}{p.dept ? " · " + p.dept : ""}</span></span>
              </label>
            ))}
          </> : <p className="muted small">{q ? "No one matches." : "No colleagues have an account yet."}</p>}
        </div>

        <label><span>Message <span className="opt">(optional)</span></span><textarea name="message" rows={2} maxLength={500} placeholder={K.why} /></label>
        {kind === "course" && <label><span>Finish by <span className="opt">(optional)</span></span><input name="due" type="date" /></label>}
        <label className="check"><input type="checkbox" name="email" defaultChecked={cfg.email} disabled={!cfg.email} /><span>Also send by email{cfg.email ? <span className="opt"> (shows your name; replies go to {me?.email})</span> : <span className="opt"> (not set up yet)</span>}</span></label>
        {err && <p className="login-err">{err}</p>}
        <div className="modal-actions"><button type="button" className="btn ghost" onClick={() => setSharing(null)}>Cancel</button><button className="btn primary" disabled={busy}>{busy ? "Sharing…" : `Share ${kind}`}</button></div>
      </form>
    </div>
  );
}
