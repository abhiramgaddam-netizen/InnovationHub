"use client";
import { useState } from "react";
import { useHub, useSection } from "@/components/HubProvider";
import { Pills } from "@/components/cards";
import { hue, initials, KIND_ICON, KIND_LABEL } from "@/components/util";

const TABS = [["tools", "Top tools"], ["builders", "Top builders"], ["community", "Built by colleagues"], ["viewed", "Most opened"]];
const RANGES = [["30d", "Last 30 days"], ["all", "All time"]];
const rank = (i) => (i < 3 ? <span className="medal">{["🥇", "🥈", "🥉"][i]}</span> : i + 1);

export default function Leaderboard() {
  const { cfg, lb, lbRange, setLbRange, setDrawerId } = useHub();
  const [tab, setTab] = useState("tools");
  if (!useSection("leaderboard")) return null;
  const rows = lb?.range === lbRange ? lb[tab] : null;

  return (
    <div className="wrap narrow">
      <div className="page-h"><h1>🏆 Leaderboard</h1><p>The most loved tools at Tecnics, and the colleagues who build them. Score = 3 per like + 2 per comment + 1 per person who opens it each day.</p></div>
      <div className="toolbar"><Pills options={TABS} value={tab} onChange={setTab} /><Pills options={RANGES} value={lbRange} onChange={setLbRange} /></div>
      <div className="box">
        {cfg.ready && !cfg.enabled ? <p className="muted">The leaderboard starts once community features are switched on (see <code>db/SETUP.md</code>).</p>
          : !rows ? <div className="loading"><div className="spinner" />Loading…</div>
          : !rows.length ? <p className="muted">No activity yet{lbRange === "30d" ? " in the last 30 days" : ""}. Like, comment on and open tools to get things going.</p>
          : tab === "builders" ? (
            <table className="btable lb">
              <thead><tr><th /><th>Colleague</th><th className="num">Tools</th><th className="num">♥</th><th className="num">💬</th><th className="num">👁</th><th className="num">Score</th></tr></thead>
              <tbody>{rows.map((b, i) => (
                <tr key={b.id} className={i < 3 ? "top3" : ""}>
                  <td className="rk">{rank(i)}</td>
                  <td><span className="av" style={{ "--h": hue(b.name || "?") }}>{initials(b.name)}</span><b>{b.name || "Former colleague"}</b>{b.dept && <span className="sub">{b.dept}</span>}</td>
                  <td className="num">{b.tools}</td><td className="num">{b.likes}</td><td className="num">{b.comments}</td><td className="num">{b.views}</td><td className="num"><b>{b.score}</b></td>
                </tr>
              ))}</tbody>
            </table>
          ) : (
            <table className="btable lb">
              <thead><tr><th /><th>Tool</th><th className="num">♥</th><th className="num">💬</th><th className="num">👁</th><th className="num">{tab === "viewed" ? "Opened by" : "Score"}</th></tr></thead>
              <tbody>{rows.map((t, i) => (
                <tr key={t.id} className={`clickable ${i < 3 ? "top3" : ""}`} onClick={() => setDrawerId(t.id)}>
                  <td className="rk">{rank(i)}</td>
                  <td><b>{t.name}</b><span className="sub">{KIND_ICON[t.kind]} {t.owner ? "by " + t.owner : KIND_LABEL[t.kind]}</span></td>
                  <td className="num">{t.likes}</td><td className="num">{t.comments}</td><td className="num">{t.views}</td><td className="num"><b>{tab === "viewed" ? t.views : t.score}</b></td>
                </tr>
              ))}</tbody>
            </table>
          )}
      </div>
    </div>
  );
}
