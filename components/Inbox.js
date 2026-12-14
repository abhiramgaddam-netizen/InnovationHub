"use client";
// Right-hand sidebar behind the bell: notifications, what was shared with me, what I shared.
import { useCallback, useEffect, useState } from "react";
import { useHub } from "./HubProvider";
import { Pills } from "./cards";
import { ago, fmtDate, hue, initials, safeUrl } from "./util";

const ICON = { course: "🎓", done: "✅", verified: "🏅", returned: "↩️", tool: "🚀", agent: "🤖" };
const STATUS = { assigned: "To do", done: "Waiting for check", verified: "Verified ✓" };
const SWITCHES = [["courses", "Courses"], ["tools", "Tools & agents"], ["email", "Emails"]];
const day = (d) => fmtDate(d + "T00:00:00");
const late = (s) => s.due && s.status === "assigned" && new Date(s.due + "T23:59:59") < new Date();

export default function Inbox() {
  const h = useHub();
  const { inboxTab: tab, setInboxTab, inbox, api, toast } = h;
  const [shares, setShares] = useState(null);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(null); // { key, action } while a note is being typed
  const [busy, setBusy] = useState(false);
  const open = Boolean(tab);

  const loadShares = useCallback(async () => {
    try { setShares(await api("/api/shares")); setError(""); } catch (e) { setError(e.message); }
  }, [api]);
  // refresh the lists when opened and whenever something new arrives
  const newest = inbox.items[0]?.id;
  useEffect(() => { if (open) loadShares(); }, [open, newest, loadShares]);

  if (!open || !h.me) return null;
  const close = () => setInboxTab(null);

  async function act(path, body, done) {
    setBusy(true);
    try { await api(path, body); toast(done); setAsking(null); await loadShares(); }
    catch (e) { toast(e.message, 6000); } finally { setBusy(false); }
  }
  const follow = (n) => {
    if (n.link.startsWith("tool:")) { close(); h.setDrawerId(n.link.slice(5)); } else if (n.link) setInboxTab(n.link);
  };
  const noteForm = (key, placeholder, label, submit) => asking?.key === key && asking.label === label && (
    <form className="note-form" onSubmit={(e) => { e.preventDefault(); submit(e.target.note.value); }}>
      <textarea name="note" rows={2} maxLength={500} placeholder={placeholder} autoFocus />
      <div className="row-btns"><button className="btn primary" disabled={busy}>{label}</button><button type="button" className="btn ghost" onClick={() => setAsking(null)}>Cancel</button></div>
    </form>
  );

  const todo = shares?.received.filter((s) => s.kind === "course" && s.status === "assigned").length || 0;
  const check = shares?.sent.reduce((n, s) => n + s.people.filter((p) => p.status === "done").length, 0) || 0;
  const withCount = (label, n) => (n ? `${label} (${n})` : label);

  return <>
    <div className="drawer-bg" onClick={close} />
    <aside className="drawer inbox" aria-label="Notifications">
      <button className="icon-btn close" onClick={close} title="Close">✕</button>
      <h2>🔔 Notifications</h2>
      <Pills options={[["all", "All"], ["received", withCount("Shared with me", todo)], ["sent", withCount("Shared by me", check)]]} value={tab} onChange={setInboxTab} />
      {error && <p className="login-err">{error}</p>}

      {tab === "all" && <>
        <div className="switches">
          <span>Notify me about</span>
          {SWITCHES.map(([id, label]) => {
            const on = !inbox.muted.includes(id);
            return <button key={id} role="switch" aria-checked={on} className={`switch ${on ? "on" : ""}`} onClick={() => h.setMuted(id, on)}><i />{label}</button>;
          })}
        </div>
        {inbox.items.length ? inbox.items.map((n) => (
          <button className={`notif ${n.read ? "" : "new"}`} key={n.id} onClick={() => follow(n)}>
            <span className="n-ic">{ICON[n.kind] || "🔔"}</span>
            <span className="n-t"><b>{n.title}</b>{n.body && <span>{n.body}</span>}<small>{ago(n.at)}</small></span>
          </button>
        )) : <p className="muted">Nothing yet. Courses, tools and agents from colleagues show up here.</p>}
      </>}

      {tab !== "all" && !shares && !error && <div className="loading"><div className="spinner" />Loading…</div>}

      {tab === "received" && shares && (shares.received.length ? shares.received.map((s) => (
        <div className="share-card" key={s.id}>
          <div className="sh-top"><b>{ICON[s.kind]} {s.title}</b>{s.kind === "course" && <span className={`st st-${s.status}`}>{STATUS[s.status]}</span>}</div>
          <span className="byline">From <b>{s.from}</b> · {ago(s.at)}{s.due && <> · <span className={late(s) ? "login-err" : ""}>{late(s) ? "was due" : "due"} {day(s.due)}</span></>}</span>
          {s.message && <p>“{s.message}”</p>}
          {s.feedback && <p className="fb">{s.from}: “{s.feedback}”</p>}
          <div className="row-btns">
            <a className="btn ghost" href={safeUrl(s.url)} target="_blank" rel="noopener">Open {s.kind} ↗</a>
            {s.kind === "course" && s.status === "assigned" && asking?.key !== s.id && <button className="btn primary" onClick={() => setAsking({ key: s.id, label: "Mark as completed" })}>✓ I completed it</button>}
          </div>
          {noteForm(s.id, "Optional: what you learned, or a link to your certificate", "Mark as completed", (note) => act(`/api/shares/${s.id}/done`, { method: "POST", body: { note } }, `${s.from} has been told ✓`))}
        </div>
      )) : <p className="muted">No one has shared anything with you yet.</p>)}

      {tab === "sent" && shares && <>
        <button className="btn primary start" onClick={() => h.setSharing({})}>📤 Share with colleagues</button>
        {shares.sent.length ? shares.sent.map((s) => (
          <div className="share-card" key={s.id}>
            <div className="sh-top"><b>{ICON[s.kind]} {s.title}</b>{s.kind === "course" && <span className="byline">{s.people.filter((p) => p.status === "verified").length}/{s.people.length} verified</span>}</div>
            <span className="byline">{ago(s.at)}{s.due && <> · due {day(s.due)}</>}</span>
            {s.kind !== "course" && <span className="byline">Sent to {s.people.map((p) => p.name).join(", ")}</span>}
            {s.kind === "course" && s.people.map((p) => {
              const key = s.id + p.id;
              const review = (ok, done) => (feedback) => act(`/api/shares/${s.id}/review`, { method: "POST", body: { userId: p.id, ok, feedback } }, done);
              return (
                <div className="sh-person" key={p.id}>
                  <div className="sh-top"><span><span className="av" style={{ "--h": hue(p.name) }}>{initials(p.name)}</span>{p.name}</span><span className={`st st-${p.status}`}>{STATUS[p.status]}</span></div>
                  {p.note && p.status !== "assigned" && <p>“{p.note}”</p>}
                  {p.status === "done" && asking?.key !== key && <div className="row-btns"><button className="btn primary" disabled={busy} onClick={() => review(true, `${p.name} has been told ✓`)("")}>✓ Verify</button><button className="btn ghost" onClick={() => setAsking({ key, label: "Send back" })}>Send back</button></div>}
                  {noteForm(key, "What's missing?", "Send back", review(false, "Sent back"))}
                </div>
              );
            })}
            <button className="link danger start" onClick={() => confirm("Remove this for everyone you shared it with?") && act(`/api/shares/${s.id}`, { method: "DELETE" }, "Removed")}>Remove</button>
          </div>
        )) : <p className="muted">Nothing shared yet. Pick something here, or use the share button on a course or tool.</p>}
      </>}
    </aside>
  </>;
}
