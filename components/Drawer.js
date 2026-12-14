"use client";
// Tool details and comments.
import { useEffect, useState } from "react";
import { useHub } from "./HubProvider";
import { Logo, priceClass } from "./cards";
import { ago, safeUrl, KIND_ICON, KIND_LABEL, ROLE_LABEL } from "./util";

export default function Drawer() {
  const h = useHub();
  const { drawerId, setDrawerId, api, comm, me, toast, patchStats } = h;
  const [comments, setComments] = useState(null);

  useEffect(() => {
    if (!drawerId) return;
    let live = true;
    setComments(null);
    api(`/api/tools/${encodeURIComponent(drawerId)}/comments`).then((c) => live && setComments(c)).catch(() => live && setComments([]));
    return () => { live = false; };
  }, [drawerId, api]);

  const t = drawerId && h.findTool(drawerId);
  if (!t) return null;
  const close = () => setDrawerId(null);
  const s = comm.stats[t.id] || {}, pref = comm.prefs[t.id];
  const canEdit = me && t.kind !== "curated" && (me.isAdmin || t.ownerId === me.id);

  async function post(e) {
    e.preventDefault();
    const form = e.target;
    try {
      const c = await api(`/api/tools/${encodeURIComponent(t.id)}/comments`, { method: "POST", body: { text: form.text.value } });
      setComments((x) => [...(x || []), c]);
      patchStats(t.id, (st) => ({ comments: st.comments + 1 }));
      form.reset();
    } catch (err) { toast(err.message); }
  }
  async function remove(id) {
    try {
      await api(`/api/comments/${id}`, { method: "DELETE" });
      setComments((x) => x.filter((c) => c.id !== id));
      patchStats(t.id, (st) => ({ comments: st.comments - 1 }));
    } catch (err) { toast(err.message); }
  }
  async function moderate() {
    try {
      await api(`/api/tools/${encodeURIComponent(t.id)}`, { method: "PATCH", body: { status: t.status === "hidden" ? "live" : "hidden" } });
      await h.loadCommunity();
      h.loadLeaderboard(h.lbRange);
      toast(t.status === "hidden" ? "Visible to everyone again" : "Hidden for everyone");
    } catch (err) { toast(err.message); }
  }

  return <>
    <div className="drawer-bg" onClick={close} />
    <aside className="drawer" aria-label="Tool details">
      <button className="icon-btn close" onClick={close} title="Close">✕</button>
      <div className="tool-h"><Logo url={t.url} fallback={t.name[0]} /><div><h2>{t.name}</h2>
        <span className={`kind k-${t.kind}`}>{KIND_ICON[t.kind]} {KIND_LABEL[t.kind]}</span>{t.price && <> <span className={`price ${priceClass(t.price)}`}>{t.price}</span></>}</div></div>
      {t.owner && <p className="byline">Shared by <b>{t.owner}</b> · {ago(t.at)}{t.status === "hidden" && <> · <span className="warn">hidden by admin</span></>}</p>}
      <p className="desc">{t.description || <span className="muted">No description.</span>}</p>
      <div className="tags">{t.roles.map((r) => <span className="rtag" key={r}>{ROLE_LABEL[r] || r}</span>)}{t.tags.map((g) => <span className="tag" key={g}>#{g}</span>)}</div>
      <div className="d-stats"><span><b>{s.likes || 0}</b> likes</span><span><b>{s.comments || 0}</b> comments</span><span><b>{s.views || 0}</b> views</span></div>
      <div className="d-acts">
        <a className="btn primary" href={safeUrl(t.url)} target="_blank" rel="noopener" onClick={() => h.recordView(t.id)}>Open ↗</a>
        <button className={`btn ${comm.liked.has(t.id) ? "liked" : "ghost"}`} onClick={() => h.toggleLike(t.id)}>♥ {comm.liked.has(t.id) ? "Liked" : "Like"}</button>
        {t.status !== "hidden" && <button className="btn ghost" onClick={() => { close(); h.shareTool(t); }}>📤 Share with colleagues</button>}
        <button className="btn ghost" onClick={() => h.setPref(t.id, "pinned")}>📌 {pref === "pinned" ? "Unpin" : "Pin"}</button>
        <button className="btn ghost" onClick={() => h.setPref(t.id, "hidden")}>{pref === "hidden" ? "↩ Show again" : "✕ Hide for me"}</button>
      </div>
      {(canEdit || me?.isAdmin) && (
        <div className="d-admin">
          {canEdit && <><button className="link" onClick={() => h.editTool(t.id)}>Edit</button><button className="link danger" onClick={() => h.deleteTool(t.id)}>Delete</button></>}
          {me.isAdmin && t.kind !== "curated" && <button className="link" onClick={moderate}>{t.status === "hidden" ? "Unhide for everyone" : "Hide for everyone (admin)"}</button>}
        </div>
      )}
      <h3 className="d-h">Comments</h3>
      <div className="comments">
        {comments == null ? <div className="loading"><div className="spinner" />Loading…</div>
          : comments.length ? comments.map((c) => (
            <div className="cmt" key={c.id}><b>{c.name}</b><span>{ago(c.at)}</span>{c.mine && <button className="x" onClick={() => remove(c.id)} title="Delete comment">✕</button>}<div>{c.text}</div></div>
          )) : <p className="muted small">No comments yet. Tried it? Say how it went.</p>}
        {me ? <form className="cmt-form" onSubmit={post}><input name="text" maxLength={500} placeholder="Add a comment…" required /><button className="btn ghost" type="submit">Post</button></form>
          : <button className="link" onClick={() => h.setAuthMode("signin")}>Sign in to comment →</button>}
      </div>
    </aside>
  </>;
}
