"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ROLES } from "@/lib/content";
import { useHub } from "@/components/HubProvider";
import { Chips, Logo, ToolCard } from "@/components/cards";
import { KIND_ICON, KIND_LABEL } from "@/components/util";

const KINDS = [["repo", "📦 GitHub repo"], ["agent", "🤖 Hosted agent"], ["app", "🧩 App / site"]];

export default function Share() {
  const router = useRouter();
  const h = useHub();
  const { cfg, me, comm, editing, setEditing, api, toast, hidden } = h;
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0); // bumping it clears the form
  const t = editing ? h.findTool(editing) : null;

  async function submit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { kind: fd.get("kind"), name: fd.get("name"), url: fd.get("url"), description: fd.get("description"), roles: fd.getAll("roles"), tags: fd.get("tags") };
    setBusy(true);
    try {
      if (editing) await api(`/api/tools/${encodeURIComponent(editing)}`, { method: "PATCH", body });
      else await api("/api/tools", { method: "POST", body });
      toast(editing ? "Saved ✓" : "Shared! Colleagues can see it now 🚀");
      setEditing(null);
      setVersion((v) => v + 1);
      await h.loadCommunity();
      h.loadLeaderboard(h.lbRange);
    } catch (err) { toast(err.message); } finally { setBusy(false); }
  }

  const mine = comm.tools.filter((x) => x.ownerId === me?.id);
  const newest = comm.tools.filter((x) => x.status === "live" && x.ownerId !== me?.id).slice(0, 6);

  return (
    <div className="wrap">
      <div className="page-h"><h1>Share a tool</h1><p>Built a GitHub repo, an agent or an app that helps you at work, or found one you love? Post it here. Colleagues can open it, like it and comment{!hidden.has("leaderboard") && <>, and the best ones climb the <button className="link" onClick={() => router.push("/leaderboard")}>leaderboard</button></>}.</p></div>
      {h.authReady && !cfg.enabled && <div className="callout"><p><b>Community features aren&apos;t switched on yet.</b> An admin needs to connect the database (see <code>db/SETUP.md</code>). Curated tools still work.</p></div>}
      {h.authReady && cfg.enabled && !me && <div className="callout"><p><b>Sign in with your work email</b> to share a tool, see your own tools and join the leaderboard.</p><button className="btn primary" onClick={() => h.setAuthMode("signin")}>Sign in</button></div>}
      {me && <div className="sugg-layout">
        <form className="box sugg-form" key={`${editing || "new"}-${version}`} onSubmit={submit} autoComplete="off">
          <h3>{t ? "Edit tool" : "Share a tool"}</h3>
          <div className="lbl">What is it?</div>
          <div className="chips">{KINDS.map(([v, label]) => <label className="chip-opt" key={v}><input type="radio" name="kind" value={v} defaultChecked={t?.kind === v} required /><span>{label}</span></label>)}</div>
          <label>Name <input name="name" maxLength={80} required placeholder="e.g. Invoice Reader agent" defaultValue={t?.name} /></label>
          <label>Link <input name="url" type="url" maxLength={300} required placeholder="https://github.com/… or https://…" defaultValue={t?.url} /></label>
          <label>What does it do? <textarea name="description" maxLength={500} rows={4} placeholder="Who is it for, and how does it help?" defaultValue={t?.description} /></label>
          <div className="lbl">Who is it for?</div>
          <Chips type="checkbox" name="roles" options={ROLES.map((r) => [r.id, `${r.icon} ${r.label}`])} checked={(v) => (t ? t.roles.includes(v) : v === "all")} />
          <label>Tags <input name="tags" maxLength={150} placeholder="e.g. agents, data, automation" defaultValue={t?.tags.join(", ")} /></label>
          <div className="row-btns"><button className="btn primary" type="submit" disabled={busy}>{t ? "Save changes" : "Share tool"}</button>{t && <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>}</div>
          <p className="fine">Everyone at Tecnics who signs in can see it. Only you and the admins can edit it.</p>
        </form>
        <div>
          <div className="sec-h first"><h2>My tools</h2></div>
          <div className="stack">
            {mine.length ? mine.map((x) => {
              const s = comm.stats[x.id] || {};
              return (
                <div className="card mytool" key={x.id}>
                  <div className="tool-h"><Logo url={x.url} fallback={x.name[0]} /><div className="tname"><h3>{x.name}</h3><span className={`kind k-${x.kind}`}>{KIND_ICON[x.kind]} {KIND_LABEL[x.kind]}</span>{x.status === "hidden" && <span className="warn"> hidden by admin</span>}</div></div>
                  <div className="tfoot"><span className="stat-btn plain">♥ {s.likes || 0}</span><span className="stat-btn plain">💬 {s.comments || 0}</span><span className="stat-btn plain">👁 {s.views || 0}</span>
                    <span className="grow" />{x.status !== "hidden" && <button className="link" onClick={() => h.shareTool(x)}>Send to people</button>}<button className="link" onClick={() => h.setDrawerId(x.id)}>View</button><button className="link" onClick={() => setEditing(x.id)}>Edit</button><button className="link danger" onClick={() => h.deleteTool(x.id)}>Delete</button></div>
                </div>
              );
            }) : <p className="muted">You haven&apos;t shared anything yet. Your tools will show up here with their likes, comments and views.</p>}
          </div>
          <div className="sec-h"><h2>Newest from colleagues</h2></div>
          <div className="grid g2">{newest.length ? newest.map((x) => <ToolCard key={x.id} t={x} />) : <p className="muted">Nothing from colleagues yet.</p>}</div>
        </div>
      </div>}
    </div>
  );
}
