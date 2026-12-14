"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROLES } from "@/lib/content";
import { useHub } from "./HubProvider";
import { hue, initials } from "./util";

// [path, label, section id that can be switched off]
const NAV = [["/", "Home"], ["/news", "News", "news"], ["/tools", "Tools", "tools"], ["/open-source", "Open Source", "oss"], ["/learn", "Learn", "learn"], ["/benchmarks", "Benchmarks", "bench"], ["/share", "Share"], ["/leaderboard", "Leaderboard", "leaderboard"]];

export default function Header() {
  const path = usePathname();
  const { cfg, me, hidden, role, setRole, loadNews, scanning, setAuthMode, signOut, nudge, inbox, openInbox, setInboxTab } = useHub();
  const [menu, setMenu] = useState(false);

  useEffect(() => setMenu(false), [path]);

  // Keep the current page's item in view when the nav is scrolled, and let the mouse wheel scroll it sideways
  const tabs = useRef(null);
  useEffect(() => {
    const nav = tabs.current, on = nav?.querySelector(".active");
    if (!on) return;
    const n = nav.getBoundingClientRect(), a = on.getBoundingClientRect();
    if (a.left < n.left) nav.scrollLeft -= n.left - a.left;
    else if (a.right > n.right) nav.scrollLeft += a.right - n.right;
  }, [path, hidden, me]);
  useEffect(() => {
    const nav = tabs.current;
    const wheel = (e) => {
      if (!e.deltaY || e.shiftKey || nav.scrollWidth <= nav.clientWidth) return;
      e.preventDefault();
      nav.scrollLeft += e.deltaY;
    };
    nav.addEventListener("wheel", wheel, { passive: false });
    return () => nav.removeEventListener("wheel", wheel);
  }, []);
  useEffect(() => {
    const close = (e) => { if (!e.target.closest("#account")) setMenu(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  useEffect(() => { document.body.classList.toggle("scanning", scanning); }, [scanning]);

  return (
    <header className="top">
      <div className="wrap top-in">
        <Link className="brand" href="/">
          <span className="logo"><span className="core" /><span className="ring" /></span>
          <span className="name"><span className="co">Tecnics</span> AI Innovation Hub</span>
        </Link>
        <nav className="tabs" ref={tabs}>
          {NAV.filter(([, , sec]) => !sec || !hidden.has(sec)).map(([href, label]) => (
            <Link key={href} href={href} className={path === href ? "active" : ""}>{label}</Link>
          ))}
        </nav>
        <button className="icon-btn" id="refreshBtn" title="Get the latest news" onClick={() => loadNews(true)}>⟳</button>
        {me && (
          <button className="icon-btn bell" onClick={openInbox} title="Notifications" aria-label={`Notifications, ${inbox.unread} new`}>
            🔔{inbox.unread > 0 && <span className="badge">{inbox.unread > 99 ? "99+" : inbox.unread}</span>}
          </button>
        )}
        <div className="account" id="account">
          {cfg.enabled && !me && <button className={`btn ms ${nudge ? "nudge" : ""}`} onClick={() => setAuthMode("signin")}>👤 Sign in</button>}
          {cfg.enabled && me && <>
            <button className="acct-btn" title={me.name} onClick={() => setMenu(!menu)}>
              <span className="avatar-btn" style={{ "--h": hue(me.email) }}>{initials(me.name)}</span>
              <span className="acct-name">{me.name.split(" ")[0] || "Me"}</span><span className="caret-d">▾</span>
            </button>
            {menu && (
              <div className="menu">
                <div className="menu-who"><b>{me.name}</b><span>{me.email}</span>{me.isAdmin && <span className="admin-tag">Admin</span>}</div>
                <Link href="/profile">👤 My profile & settings</Link>
                <button onClick={() => { setMenu(false); setInboxTab("received"); }}>📥 Shared with me</button>
                <Link href="/share">🚀 My tools</Link>
                {!hidden.has("prompts") && <Link href="/prompts">⚡ Prompts</Link>}
                {!hidden.has("digest") && <Link href="/digest">🗞️ Weekly digest</Link>}
                <button onClick={() => { setMenu(false); signOut(); }}>↪ Sign out</button>
              </div>
            )}
          </>}
        </div>
      </div>
      {/* role picker for when accounts are off; with accounts on, the role is chosen at sign-up */}
      {cfg.ready && !cfg.enabled && (
        <div className="rolebar">
          <div className="wrap rolebar-in">
            <span className="rb-label">I work in</span>
            <div className="roles">{ROLES.map((r) => <button key={r.id} className={`role ${r.id === role ? "on" : ""}`} onClick={() => setRole(r.id)}>{r.icon} {r.label}</button>)}</div>
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  const { data } = useHub();
  const sources = data ? data.status.filter((s) => s.ok).length : 17;
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <div><b>Tecnics AI Innovation Hub</b> collects news from <span>{sources}</span> live sources every 15 minutes: company blogs (OpenAI, Google, NVIDIA, AWS), tech news, arXiv research, Hacker News, Hugging Face and GitHub.</div>
        <div className="muted">Built something useful? <Link className="link" href="/share">Share it with the company →</Link></div>
      </div>
    </footer>
  );
}
