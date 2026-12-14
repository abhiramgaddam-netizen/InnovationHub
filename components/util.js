import { TOOLS } from "@/lib/content";

export const safeUrl = (u = "") => (/^https?:\/\//i.test(u) ? u : "#");
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
export const favicon = (u) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host(u))}&sz=64`;
export const fmtN = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "k" : String(n ?? 0));
export const hue = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 11);
export const initials = (n = "") => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "🙂";
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");
export function ago(d) {
  if (!d) return "";
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + " min ago";
  if (s < 86400) return Math.round(s / 3600) + " h ago";
  const days = Math.round(s / 86400);
  return days === 1 ? "yesterday" : days + " days ago";
}
// role's own items first, then general ("all") items; "Everyone" sees everything, general first
export function forRole(list, r) {
  if (r === "all") return [...list.filter((x) => x.roles.includes("all")), ...list.filter((x) => !x.roles.includes("all"))];
  const own = list.filter((x) => x.roles.includes(r));
  return [...own, ...list.filter((x) => !own.includes(x) && x.roles.includes("all"))];
}

export const ROLE_LABEL = { all: "Everyone", dev: "Developers", mgmt: "Management", mkt: "Marketing", sales: "Sales" };
export const KIND_LABEL = { curated: "Curated", repo: "GitHub repo", agent: "Hosted agent", app: "App" };
export const KIND_ICON = { curated: "⭐", repo: "📦", agent: "🤖", app: "🧩" };
// sections a person can switch off (Home and Share always stay). Must match SECTIONS in lib/db.js.
export const SECTION_LIST = [["news", "📰 News"], ["tools", "🧰 Tools"], ["oss", "🧩 Open source"], ["learn", "🎓 Courses"], ["prompts", "⚡ Prompts"], ["bench", "📈 Benchmarks"], ["digest", "🗞️ Weekly digest"], ["leaderboard", "🏆 Leaderboard"]];

// rough match of curated tools (which have no tags) to someone's interests
const INTEREST_RE = {
  coding: /code|coding|developer|IDE|editor|repo|app/i, writing: /writ|grammar|email|copy|tone/i, data: /data|sql|analytics|CRM|lead|enrich/i,
  design: /design|image|UI|visual|diagram|poster/i, automation: /automat|workflow|agent|deploy/i, agents: /agent/i,
  research: /research|search|sources|docs|PDF|answer/i, productivity: /meeting|notes|summar|presentation|slides|plan/i,
  video: /video|caption/i, voice: /voice|audio|podcast/i,
};
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); // must match lib/community.js
export const CURATED = TOOLS.map((t) => ({ id: "c-" + slug(t.name), name: t.name, url: t.url, kind: "curated", roles: t.roles, price: t.price, description: t.what, tags: [] }));

// pinned first, then the person's role, then their interests, then general tools; hidden ones dropped
export function personalTools({ all, role, interests = [], prefs, showHidden = false }) {
  const pinned = (t) => prefs[t.id] === "pinned";
  const fits = (t) => role === "all" || t.roles.includes(role) || t.roles.includes("all");
  const interest = (t) => interests.some((i) => t.tags.includes(i) || INTEREST_RE[i]?.test(`${t.name} ${t.description}`));
  const score = (t) => (pinned(t) ? 100 : 0) + (role !== "all" && t.roles.includes(role) ? 10 : 0) + (interest(t) ? 5 : 0) + (t.roles.includes("all") ? 1 : 0);
  return all
    .filter((t) => (showHidden ? prefs[t.id] === "hidden" : prefs[t.id] !== "hidden"))
    .filter((t) => pinned(t) || showHidden || fits(t))
    .map((t, i) => [t, score(t), i])
    .sort((a, b) => b[1] - a[1] || a[2] - b[2])
    .map((x) => x[0]);
}
