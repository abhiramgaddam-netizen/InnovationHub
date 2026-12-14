"use client";
import { useEffect, useState } from "react";
import { BENCHMARKS } from "@/lib/content";
import { useSection } from "@/components/HubProvider";
import { Logo, Pills } from "@/components/cards";
import { ago, fmtDate, fmtN, safeUrl } from "@/components/util";

const ORG = { anthropic: "Anthropic", openai: "OpenAI", google: "Google", meta: "Meta", xai: "xAI", deepseek: "DeepSeek", alibaba: "Alibaba", moonshot: "Moonshot AI", "microsoft-ai": "Microsoft AI", mistral: "Mistral", zai: "Z.ai", minimax: "MiniMax", bytedance: "ByteDance", amazon: "Amazon", tencent: "Tencent" };
const orgName = (o) => ORG[o] || (o ? o.charAt(0).toUpperCase() + o.slice(1) : "");
const price = (v) => (v == null ? "–" : v === 0 ? "Free" : "$" + v.toFixed(v < 10 ? 2 : 0));
const Bar = ({ width }) => <span className="bar"><i style={{ width: width + "%" }} /></span>;
const Out = ({ href, children, className = "link" }) => <a className={className} href={href} target="_blank" rel="noopener">{children}</a>;

function Arena({ board }) {
  const isScore = board.kind === "score";
  const vals = board.top.map((r) => r.value || 0), max = Math.max(...vals), min = Math.min(...vals);
  const width = (v) => Math.max(8, max === min ? 100 : 30 + ((v - min) / (max - min)) * 70);
  return (
    <table className="btable">
      <thead><tr><th /><th>Model</th><th>{isScore ? "Success score" : "Arena score"}</th><th className="num">{isScore ? "Cost / task" : "Votes"}</th><th className="num">License</th></tr></thead>
      <tbody>{board.top.map((r) => {
        const closed = /proprietary/i.test(r.license);
        return (
          <tr key={r.model}>
            <td className="rk">{r.rank}</td>
            <td><b>{r.model}</b><span className="sub">{orgName(r.org)}</span></td>
            <td><Bar width={width(r.value || 0)} /><b>{r.value == null ? "–" : isScore ? (r.value * 100).toFixed(1) + "%" : Math.round(r.value)}</b></td>
            <td className="num">{isScore ? (r.cost != null ? "$" + r.cost.toFixed(2) : "–") : r.votes != null ? fmtN(r.votes) : "–"}</td>
            <td className="num"><span className={`lic ${closed ? "" : "open"}`}>{closed ? "Proprietary" : r.license || "–"}</span></td>
          </tr>
        );
      })}</tbody>
    </table>
  );
}

export default function Benchmarks() {
  const [b, setB] = useState(undefined); // undefined = loading
  const [tab, setTab] = useState(0);
  useEffect(() => { fetch("/api/benchmarks").then((r) => r.json()).then(setB).catch(() => setB(null)); }, []);
  if (!useSection("bench")) return null;
  const boards = b?.arena || [];
  const board = boards[Math.min(tab, boards.length - 1)];
  const aaMax = b?.aa?.[0]?.intelligence;

  return (
    <div className="wrap">
      <div className="page-h"><h1>Which AI is best right now?</h1><p>Independent leaderboards that test models on intelligence, coding, speed and price. Use them before choosing a model or tool.</p></div>

      <div className="box bench-box">
        <div className="box-h"><h2>🏆 LMArena leaderboard <span className="fresh">{board?.published ? "Updated " + fmtDate(board.published) : ""}</span></h2><Out href="https://lmarena.ai/leaderboard">lmarena.ai ↗</Out></div>
        <p className="bench-note">Rankings from millions of real people comparing two anonymous AI answers side by side. Updated weekly by LMArena.</p>
        {board ? <>
          <div style={{ marginBottom: 6 }}><Pills options={boards.map((x, i) => [i, `${x.icon} ${x.label}`])} value={tab} onChange={setTab} /></div>
          <p className="bench-note">{board.about}</p>
          <Arena board={board} />
        </> : b === undefined ? <div className="loading"><div className="spinner" />Loading the latest rankings…</div>
          : <p className="muted">Couldn&apos;t load LMArena right now. <Out href="https://lmarena.ai/leaderboard">Open lmarena.ai ↗</Out></p>}
      </div>

      <div className="box bench-box">
        <div className="box-h"><h2>🆕 Newest models <span className="fresh">{b?.newest?.length ? "Live" : ""}</span></h2><Out href="https://openrouter.ai/models">openrouter.ai ↗</Out></div>
        <p className="bench-note">The latest models released by major AI labs, with price per 1 million tokens (input / output).</p>
        {b?.newest?.length ? (
          <table className="btable">
            <thead><tr><th>Model</th><th>Released</th><th className="num">Context</th><th className="num">Price in / out</th></tr></thead>
            <tbody>{b.newest.map((m) => (
              <tr key={m.id}>
                <td><a href={safeUrl(m.url)} target="_blank" rel="noopener"><b>{m.name}</b></a><span className="sub">{m.id.split("/")[0]}</span></td>
                <td>{fmtDate(m.created)} <span className="sub">{ago(m.created)}</span></td>
                <td className="num">{m.context ? fmtN(m.context) : "–"}</td>
                <td className="num">{price(m.input)} / {price(m.output)}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : b !== undefined && <p className="muted">Couldn&apos;t load the newest models right now.</p>}
      </div>

      <div className="box bench-box">
        <div className="box-h"><h2>📊 Artificial Analysis Intelligence Index</h2><Out href="https://artificialanalysis.ai/leaderboards/models">Full leaderboard ↗</Out></div>
        {b?.aa?.length ? (
          <table className="btable">
            <thead><tr><th /><th>Model</th><th>Intelligence</th><th className="num">Coding</th><th className="num">$ / 1M tokens</th><th className="num">Speed (tok/s)</th></tr></thead>
            <tbody>{b.aa.map((m, i) => (
              <tr key={m.name}>
                <td className="rk">{i + 1}</td>
                <td><b>{m.name}</b><span className="sub">{m.creator}</span></td>
                <td><Bar width={Math.max(4, (m.intelligence / aaMax) * 100)} /><b>{m.intelligence.toFixed(1)}</b></td>
                <td className="num">{m.coding != null ? m.coding.toFixed(1) : "–"}</td>
                <td className="num">{m.price != null ? "$" + m.price.toFixed(2) : "–"}</td>
                <td className="num">{m.speed != null ? Math.round(m.speed) : "–"}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : (
          <div className="callout"><p><b>Independent scores for intelligence, coding, speed and price.</b> Open their live leaderboard, or add a free <code>ARTIFICIAL_ANALYSIS_API_KEY</code> to the environment variables to show the table here.</p><Out className="btn primary" href="https://artificialanalysis.ai/leaderboards/models">Open leaderboard ↗</Out></div>
        )}
      </div>

      <div className="sec-h"><h2>📌 Leaderboards to bookmark</h2></div>
      <div className="grid g3">{BENCHMARKS.map((x) => (
        <a className="card bcard reveal" key={x.url} href={safeUrl(x.url)} target="_blank" rel="noopener">
          <div className="tool-h"><Logo url={x.url} fallback="🏆" /><h3>{x.name}</h3></div>
          <p>{x.measures}</p>
          <div className="good">👉 {x.good}</div>
        </a>
      ))}</div>
    </div>
  );
}
