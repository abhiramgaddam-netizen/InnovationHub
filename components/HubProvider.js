"use client";
// Shared state for the whole hub: chosen role, news, projects, the signed-in person and community data.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { ROLES, ROLE_NEWS } from "@/lib/content";
import { CURATED } from "./util";

const Ctx = createContext(null);
export const useHub = () => useContext(Ctx);
const EMPTY = { tools: [], stats: {}, liked: new Set(), prefs: {} };
const NO_INBOX = { items: [], unread: 0, muted: [] };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Who is signed in, as far as the browser already knows. Shown until the server sends the real profile.
function quickProfile(user) {
  const m = user.user_metadata || {};
  let known = null;
  try { known = JSON.parse(localStorage.getItem("hub-me")); } catch {}
  const name = (known?.id === user.id && known.name) || m.full_name || user.email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return { id: user.id, email: user.email, name, dept: "", role: "all", interests: [], hiddenSections: [], onboarded: true, loading: true };
}

export default function HubProvider({ children }) {
  const router = useRouter();
  const [role, setRoleState] = useState("all");
  const [data, setData] = useState(null);
  const [offline, setOffline] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [oss, setOss] = useState([]);
  const [cfg, setCfg] = useState({ enabled: false, interests: [], domains: [], ready: false });
  const [me, setMe] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [comm, setComm] = useState(EMPTY);
  const [lb, setLb] = useState(null);
  const [lbRange, setLbRange] = useState("30d");
  const [authMode, setAuthMode] = useState(null); // null | signin | signup | forgot | reset
  const [drawerId, setDrawerId] = useState(null);
  const [inbox, setInbox] = useState(NO_INBOX);
  const [inboxTab, setInboxTab] = useState(null); // null | all | received | sent
  const [sharing, setSharing] = useState(null); // the course, tool or agent being shared, {} to pick one
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [nudge, setNudge] = useState(false);
  const sb = useRef(null);
  const started = useRef(false);
  const timer = useRef(null);

  const toast = useCallback((msg, ms = 1800) => {
    setMessage(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), ms);
  }, []);

  const api = useCallback(async (path, { method = "GET", body, keepalive = false } = {}) => {
    const headers = {};
    const token = sb.current ? (await sb.current.auth.getSession()).data.session?.access_token : null;
    if (token) headers.Authorization = "Bearer " + token;
    if (body) headers["Content-Type"] = "application/json";
    const r = await fetch(path, { method, headers, keepalive, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Something went wrong");
    return j;
  }, []);

  const saveRole = useCallback((r) => { setRoleState(r); localStorage.setItem("hub-role", r); }, []);

  const loadNews = useCallback(async (force = false) => {
    setScanning(true);
    try {
      const r = await fetch("/api/data" + (force ? "?refresh=1" : ""));
      if (!r.ok) throw new Error();
      setData(await r.json());
      setOffline(false);
      if (force) toast("News updated ✓");
    } catch { setOffline(true); } finally { setScanning(false); }
  }, [toast]);

  const loadCommunity = useCallback(async () => {
    if (!sb.current) return;
    try {
      const j = await api("/api/tools");
      setComm({ tools: j.tools, stats: j.stats, liked: new Set(j.liked), prefs: j.prefs });
    } catch (e) { console.warn(e); }
  }, [api]);

  const loadLeaderboard = useCallback(async (range) => {
    if (!sb.current) return;
    try { setLb(await api("/api/leaderboard?range=" + range)); } catch { setLb({ range, tools: [], viewed: [], builders: [], community: [] }); }
  }, [api]);

  // start-up: role, news, projects, then accounts
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setRoleState(localStorage.getItem("hub-role") || "all");
    loadNews();
    fetch("/api/opensource").then((r) => r.json()).then((j) => setOss(j.items || [])).catch(() => {});
    setInterval(() => loadNews(), 10 * 60 * 1000);

    (async () => {
      let c = null;
      try { c = await (await fetch("/api/config")).json(); } catch {}
      if (!c?.enabled) { setCfg((x) => ({ ...x, ready: true })); setAuthReady(true); return; }
      const client = createClient(c.supabaseUrl, c.anonKey, { auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true } });
      sb.current = client;
      setCfg({ enabled: true, interests: c.interests || [], domains: c.domains || [], email: Boolean(c.email), ready: true });

      let run = 0; // a newer sign-in or sign-out makes older answers irrelevant
      const onSession = async (user) => {
        const mine = ++run;
        setMe(user ? quickProfile(user) : null); // show the name right away
        if (/[?&](code|error)=/.test(location.search)) {
          const err = new URLSearchParams(location.search).get("error_description");
          history.replaceState(null, "", location.pathname);
          if (err) toast(err, 6000);
        }
        let person = null, problem = "";
        for (let i = 0; user && !person && i < 3; i++) {
          if (i) await wait(1000 * i); // right after sign-in the first answer can be empty or fail, so try again
          try { person = await api("/api/me"); problem = "please sign in again."; } catch (e) { problem = e.message; }
          if (mine !== run) return;
          if (/company account/.test(problem)) break;
        }
        if (user && !person) {
          // never fail silently: signed in, but the server couldn't load the profile
          if (/company account/.test(problem)) client.auth.signOut();
          toast(/company account/.test(problem) ? problem : "Signed in, but your profile couldn't load: " + problem, 8000);
        }
        setMe(person);
        setAuthReady(true);
        if (person) {
          if (person.onboarded) saveRole(person.role);
          else router.push("/profile"); // accounts made before sign-up asked for role and sections
        }
        loadCommunity();
      };

      let last;
      // callbacks must not await supabase calls directly, so hop to a new task
      client.auth.onAuthStateChange((ev, session) => {
        if (ev === "PASSWORD_RECOVERY") setTimeout(() => setAuthMode("reset"), 0);
        const uid = session?.user?.id || null;
        if (ev === "TOKEN_REFRESHED" || uid === last) return;
        last = uid;
        setTimeout(() => onSession(session?.user), 0);
      });
      setInterval(() => loadCommunity(), 5 * 60 * 1000);
    })();
  }, [api, loadCommunity, loadNews, router, saveRole, toast]);

  useEffect(() => { if (cfg.enabled) loadLeaderboard(lbRange); }, [cfg.enabled, lbRange, loadLeaderboard, me]);

  // remember the name, so the next visit shows the right one straight away
  useEffect(() => { if (me && !me.loading) localStorage.setItem("hub-me", JSON.stringify({ id: me.id, name: me.name })); }, [me]);

  // notifications: on sign-in, every minute while the tab is visible, and when coming back to it
  const myId = me && !me.loading ? me.id : null;
  const loadInbox = useCallback(async () => {
    try { setInbox(await api("/api/notifications")); } catch (e) { console.warn(e.message); }
  }, [api]);
  useEffect(() => {
    if (!myId) { setInbox(NO_INBOX); setInboxTab(null); setSharing(null); return; }
    const check = () => { if (document.visibilityState === "visible") loadInbox(); };
    check();
    const t = setInterval(check, 60 * 1000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, [myId, loadInbox]);

  // links in emails look like /?inbox=received
  useEffect(() => {
    if (!authReady) return;
    const tab = new URLSearchParams(location.search).get("inbox");
    if (!["received", "sent"].includes(tab)) return;
    if (!myId) { setAuthMode("signin"); return; }
    history.replaceState(null, "", location.pathname);
    setInboxTab(tab);
  }, [authReady, myId]);

  const openInbox = () => {
    setInboxTab("all");
    const newest = inbox.items[0]?.id;
    if (!inbox.unread || !newest) return;
    setInbox((x) => ({ ...x, unread: 0 })); // the new ones stay highlighted until the next refresh
    api("/api/notifications", { method: "PUT", body: { readUpTo: newest } }).catch((e) => toast(e.message));
  };
  const setMuted = async (what, off) => {
    const old = inbox.muted, muted = off ? [...old, what] : old.filter((x) => x !== what);
    setInbox((x) => ({ ...x, muted }));
    try { await api("/api/notifications", { method: "PUT", body: { muted } }); } catch (e) { setInbox((x) => ({ ...x, muted: old })); toast(e.message, 6000); }
  };
  const shareWith = (item) => { if (signedIn("share with colleagues")) setSharing(item); }; // { kind, title, url }
  const shareTool = (t) => shareWith({ kind: t.kind === "agent" ? "agent" : "tool", title: t.name, url: t.url });

  const setRole = (r) => {
    saveRole(r);
    if (me) api("/api/me", { method: "PUT", body: { role: r } }).then(setMe).catch(() => {});
    toast(`Showing ${ROLES.find((x) => x.id === r)?.tagline.toLowerCase()}`);
  };

  const signOut = async () => {
    await sb.current.auth.signOut();
    setMe(null);
    saveRole("all");
    toast("Signed out");
  };

  const signedIn = (what) => {
    if (me) return true;
    toast(`Sign in with your work email to ${what}`);
    setNudge(true);
    setTimeout(() => setNudge(false), 1200);
    return false;
  };

  const patchStats = (id, f) => setComm((c) => {
    const s = c.stats[id] || { likes: 0, views: 0, comments: 0 };
    return { ...c, stats: { ...c.stats, [id]: { ...s, ...f(s) } } };
  });
  const setLiked = (id, on) => setComm((c) => {
    const liked = new Set(c.liked);
    on ? liked.add(id) : liked.delete(id);
    return { ...c, liked };
  });

  const toggleLike = async (id) => {
    if (!signedIn("like tools")) return;
    const was = comm.liked.has(id);
    setLiked(id, !was);
    patchStats(id, (s) => ({ likes: s.likes + (was ? -1 : 1) }));
    try {
      const { likes } = await api(`/api/tools/${encodeURIComponent(id)}/like`, { method: was ? "DELETE" : "POST" });
      patchStats(id, () => ({ likes }));
    } catch (e) {
      setLiked(id, was);
      patchStats(id, (s) => ({ likes: s.likes + (was ? 1 : -1) }));
      toast(e.message);
    }
  };

  const setPref = async (id, pref) => {
    if (!signedIn("personalize your tools")) return;
    const old = comm.prefs[id], next = old === pref ? null : pref;
    const apply = (value) => setComm((c) => {
      const prefs = { ...c.prefs };
      value ? (prefs[id] = value) : delete prefs[id];
      return { ...c, prefs };
    });
    apply(next);
    try {
      await api(`/api/tools/${encodeURIComponent(id)}/pref`, next ? { method: "PUT", body: { pref: next } } : { method: "DELETE" });
      toast(next === "pinned" ? "Pinned to the top 📌" : next === "hidden" ? "Hidden. Find it again under 🙈 Hidden on the Tools page" : "Done ✓");
    } catch (e) { apply(old); toast(e.message); }
  };

  const recordView = (id) => { if (me) api(`/api/tools/${encodeURIComponent(id)}/view`, { method: "POST", body: {}, keepalive: true }).catch(() => {}); };

  const deleteTool = async (id) => {
    if (!confirm("Delete this tool? Its likes, comments and views are deleted too.")) return;
    try {
      await api(`/api/tools/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Deleted");
      setDrawerId(null);
      await loadCommunity();
      loadLeaderboard(lbRange);
    } catch (e) { toast(e.message); }
  };

  const editTool = (id) => { setEditing(id); setDrawerId(null); router.push("/share"); };

  const allTools = useMemo(() => [...CURATED, ...comm.tools.filter((t) => t.status === "live")], [comm.tools]);
  const findTool = (id) => CURATED.find((t) => t.id === id) || comm.tools.find((t) => t.id === id);

  // this week's stories, narrowed to the role when there are enough of them
  const roleNews = useMemo(() => {
    if (!data) return [];
    const all = data.news.filter((n) => !n.date || Date.now() - new Date(n.date) <= 7 * 86400e3);
    if (role === "all") return all;
    const mine = all.filter((n) => ROLE_NEWS[role].test(`${n.title} ${n.summary}`));
    return mine.length >= 6 ? mine : all;
  }, [data, role]);

  const value = {
    role, setRole, saveRole, roleName: role === "all" ? "everyone" : ROLES.find((r) => r.id === role)?.label.toLowerCase(),
    data, offline, scanning, loadNews, roleNews, oss,
    cfg, me, setMe, authReady, sb, api, comm, setComm, allTools, findTool, patchStats,
    lb, lbRange, setLbRange, loadLeaderboard, loadCommunity,
    hidden: new Set(me?.hiddenSections || []),
    authMode, setAuthMode, drawerId, setDrawerId, editing, setEditing, message, toast, nudge,
    inbox, inboxTab, setInboxTab, openInbox, setMuted, sharing, setSharing, shareWith, shareTool,
    signOut, signedIn, toggleLike, setPref, recordView, deleteTool, editTool,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// pages of a section the person switched off send them home
export function useSection(id) {
  const { hidden } = useHub();
  const router = useRouter();
  const off = hidden.has(id);
  useEffect(() => { if (off) router.replace("/"); }, [off, router]);
  return !off;
}
