"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { COURSES, PROMPTS } from "@/lib/content";
import { useHub } from "@/components/HubProvider";
import { CourseRow, NewsCard, OssCard, PromptCard, ToolCard } from "@/components/cards";
import { ago, forRole, personalTools, KIND_LABEL } from "@/components/util";

const PHRASES = ["AI for developers 💻", "AI for managers 📊", "AI for marketing 📣", "AI for sales 🤝", "AI for everyone ✨"];
function Typed() {
  const [text, setText] = useState("");
  useEffect(() => {
    let t;
    const type = (i, j, del) => {
      const p = [...PHRASES[i % PHRASES.length]];
      setText(p.slice(0, j).join(""));
      if (!del && j === p.length) t = setTimeout(() => type(i, j, true), 1600);
      else if (del && j === 0) t = setTimeout(() => type(i + 1, 0, false), 250);
      else t = setTimeout(() => type(i, j + (del ? -1 : 1), del), del ? 28 : 55);
    };
    type(0, 0, false);
    return () => clearTimeout(t);
  }, []);
  return <p className="typed-line"><span id="typed">{text}</span><span className="caret" /></p>;
}

function CountUp({ to }) {
  const [n, setN] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = from.current, t0 = performance.now();
    let frame;
    const step = (t) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 900));
      from.current = Math.round(start + (to - start) * (1 - Math.pow(1 - p, 3)));
      setN(from.current);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <span className="v">{n}</span>;
}

function Head({ title, more, to }) {
  const router = useRouter();
  return <div className="sec-h reveal"><h2>{title}</h2><button className="link" onClick={() => router.push(to)}>{more}</button></div>;
}

export default function Home() {
  const router = useRouter();
  const h = useHub();
  const { role, data, offline, roleNews, oss, cfg, comm, hidden, lb, setDrawerId } = h;
  const [day, setDay] = useState(0);
  useEffect(() => setDay(Math.floor(Date.now() / 86400e3)), []);

  const tools = personalTools({ all: h.allTools, role, interests: h.me?.interests, prefs: comm.prefs });
  const courses = forRole(COURSES, role), prompts = forRole(PROMPTS, role);
  const ownPrompts = role === "all" ? prompts : prompts.filter((p) => p.roles.includes(role));
  // prefer stories with pictures on the home page
  const news = [...roleNews.filter((n) => n.image), ...roleNews.filter((n) => !n.image)].slice(0, 6);
  const seen = new Set();
  const projects = oss.filter((p) => !seen.has(p.group) && seen.add(p.group)).slice(0, 4);
  const shared = comm.tools
    .filter((t) => t.status === "live" && comm.prefs[t.id] !== "hidden" && (role === "all" || t.roles.includes(role) || t.roles.includes("all")))
    .sort((a, b) => (comm.stats[b.id]?.likes || 0) - (comm.stats[a.id]?.likes || 0));
  const trending = (lb?.range === "30d" ? lb.tools : []).slice(0, 5);
  const on = (sec) => !hidden.has(sec);
  const stats = [["news", "/news", roleNews.length, "news this week"], ["tools", "/tools", tools.length, "AI tools"], ["learn", "/learn", courses.length, "free courses"], ["prompts", "/prompts", prompts.length, "ready prompts"]];

  return <>
    <div className="hero">
      <div className="blob b1" /><div className="blob b2" /><div className="blob b3" />
      <div className="wrap hero-in">
        <div className="hero-text">
          <span className="live"><span className="pulse" /><span>{data ? `Live · ${data.status.filter((s) => s.ok).length} sources · updated ${ago(data.updatedAt)}` : offline ? "Offline. Showing tools, courses and prompts." : "Connecting to live sources…"}</span></span>
          <h1>Your daily dose of <span className="grad">AI innovation</span></h1>
          <Typed />
          <p className="lead">Latest AI news, free tools, free courses and copy-paste prompts, picked for your role. Updated automatically.</p>
          <div className="cta">
            {on("tools") && <button className="btn primary" onClick={() => router.push("/tools")}>Explore tools →</button>}
            {on("learn") && <button className="btn ghost" onClick={() => router.push("/learn")}>Start learning</button>}
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit o1"><span>💻</span></div><div className="orbit o2"><span>📊</span></div><div className="orbit o3"><span>📣</span></div><div className="orbit o4"><span>🤝</span></div>
          <div className="ring r1" /><div className="ring r2" /><div className="ring r3" />
          <div className="sun"><span>AI</span></div>
        </div>
      </div>
    </div>

    <div className="wrap">
      <div className="stats reveal">
        {stats.filter(([sec]) => on(sec)).map(([sec, to, n, label]) => <button className="stat" key={sec} onClick={() => router.push(to)}><CountUp to={n} /><span className="k">{label}</span></button>)}
      </div>

      {on("news") && <div>
        <Head title={`📰 Latest for ${h.roleName}`} more="All news →" to="/news" />
        <div className="grid g3">{data ? news.map((n) => <NewsCard key={n.id} n={n} />) : [1, 2, 3].map((i) => <div className="skel" key={i} />)}</div>
      </div>}

      {on("tools") && <div>
        <Head title="🧰 Tools to try" more="All tools →" to="/tools" />
        <div className="grid g4">{tools.slice(0, 8).map((t) => <ToolCard key={t.id} t={t} />)}</div>
      </div>}

      {on("oss") && (role === "dev" || role === "all") && projects.length > 0 && <div>
        <Head title="🧩 Open source you can build on" more="All projects →" to="/open-source" />
        <div className="grid g4">{projects.map((p) => <OssCard key={p.repo} p={p} />)}</div>
      </div>}

      {cfg.enabled && <div className={on("leaderboard") ? "split" : ""}>
        <div>
          <Head title="🚀 Built by colleagues" more="Share yours →" to="/share" />
          <div className="grid g2">{shared.length ? shared.slice(0, 4).map((t) => <ToolCard key={t.id} t={t} />)
            : <div className="card empty-card"><p>Nobody has shared a tool yet.</p><button className="btn primary" onClick={() => router.push("/share")}>Share the first one 🚀</button></div>}</div>
        </div>
        {on("leaderboard") && <div>
          <Head title="🏆 Trending this month" more="Leaderboard →" to="/leaderboard" />
          <div className="box">{trending.length
            ? <ol className="rank trend">{trending.map((t) => <li className="clickable" key={t.id} onClick={() => setDrawerId(t.id)}><div className="t"><b>{t.name}</b><span>{t.owner ? "by " + t.owner : KIND_LABEL[t.kind]}</span></div><span className="m">♥ {t.likes} · 👁 {t.views}</span></li>)}</ol>
            : <p className="muted">No likes or views this month yet.</p>}</div>
        </div>}
      </div>}

      <div className={on("learn") && on("prompts") ? "split" : ""}>
        {on("learn") && <div>
          <Head title="🎓 Start learning (free)" more="All courses →" to="/learn" />
          <div className="stack">{courses.slice(0, 4).map((c) => <CourseRow key={c.url} c={c} />)}</div>
        </div>}
        {on("prompts") && <div>
          <Head title="⚡ Prompt of the day" more="All prompts →" to="/prompts" />
          {ownPrompts.length > 0 && <PromptCard p={ownPrompts[day % ownPrompts.length]} featured />}
        </div>}
      </div>
    </div>
  </>;
}
