// Community API: profiles, employee-shared tools, opt in/out, likes, comments, views, leaderboard.
// Served by app/api/[...path]/route.js.
import { db, q, enabled, getUser, requireUser, HttpError, SUPABASE_URL, ANON_KEY, DOMAINS, ROLES, INTERESTS, SECTIONS } from "./db.js";
import { TOOLS } from "./content.js";
import { handleInbox, isInboxRoute, notifyNewTool } from "./inbox.js";
import { mailEnabled } from "./mail.js";


const KINDS = ["repo", "agent", "app"];

// Same rule as slug() in components/util.js: curated tool ids are "c-" + slug(name)
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Curated tools live in lib/content.js. Their ids are "c-" + slug(name), used for likes and views.
const curated = new Map(TOOLS.map((t) => ["c-" + slug(t.name), { id: "c-" + slug(t.name), name: t.name, url: t.url, kind: "curated", roles: t.roles, description: t.what }]));
const curatedTools = async () => curated;

// ---------------------------------------------------------------- validation
const clip = (v, n) => String(v ?? "").trim().slice(0, n);
const list = (v, allowed, max) => [...new Set((Array.isArray(v) ? v : String(v ?? "").split(",")).map((x) => String(x).trim().toLowerCase()).filter((x) => x && (!allowed || allowed.includes(x))))].slice(0, max);
const tags = (v) => list(v, null, 6).map((t) => t.replace(/[^a-z0-9 +#.-]/g, "").slice(0, 24)).filter(Boolean);

function toolInput(body, partial = false) {
  const out = {};
  if (!partial || "name" in body) {
    out.name = clip(body.name, 80);
    if (!out.name) throw new HttpError(400, "Please give the tool a name.");
  }
  if (!partial || "url" in body) {
    out.url = clip(body.url, 300);
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(out.url)) throw new HttpError(400, "The link must be a full address starting with http:// or https://");
  }
  if (!partial || "kind" in body) {
    out.kind = KINDS.includes(body.kind) ? body.kind : null;
    if (!out.kind) throw new HttpError(400, "Pick what kind of tool it is.");
  }
  if (!partial || "description" in body) out.description = clip(body.description, 500);
  if (!partial || "roles" in body) out.roles = list(body.roles, ROLES, 5).length ? list(body.roles, ROLES, 5) : ["all"];
  if (!partial || "tags" in body) out.tags = tags(body.tags);
  return out;
}

const publicProfile = (p) => ({ id: p.id, email: p.email, name: p.name, dept: p.dept, role: p.role, interests: p.interests, isAdmin: p.is_admin, onboarded: p.onboarded, hiddenSections: p.hidden_sections || [], since: p.created_at });
const shapeTool = (t) => ({ id: t.id, name: t.name, url: t.url, kind: t.kind, description: t.description, roles: t.roles, tags: t.tags, status: t.status, at: t.created_at, ownerId: t.owner_id, owner: t.owner?.name || "Former colleague" });

async function findTool(id) {
  if (id.startsWith("c-")) {
    const c = (await curatedTools()).get(id);
    if (!c) throw new HttpError(404, "Tool not found.");
    return c;
  }
  const t = await q(db.from("tools").select("*").eq("id", id).maybeSingle());
  if (!t) throw new HttpError(404, "Tool not found.");
  return t;
}
const canEdit = (user, t) => user.is_admin || (t.owner_id && t.owner_id === user.id);
// a hidden tool is only reachable by its owner and admins
async function findVisibleTool(id, user) {
  const t = await findTool(id);
  if (t.status === "hidden" && !canEdit(user, t)) throw new HttpError(404, "Tool not found.");
  return t;
}

async function statsMap() {
  const rows = await q(db.from("tool_stats").select("*"));
  return Object.fromEntries(rows.map((r) => [r.tool_id, r]));
}

const signupHits = new Map(); // ip -> recent sign-up attempt times (10 per 10 minutes)

// ---------------------------------------------------------------- routes
export function isCommunityRoute(p) {
  return p === "/api/config" || p === "/api/signup" || p === "/api/me" || p === "/api/leaderboard" || p.startsWith("/api/tools") || p.startsWith("/api/comments/") || isInboxRoute(p);
}

export async function handleCommunity(req, res, url, { send, readBody }) {
  const p = url.pathname, m = req.method;
  try {
    if (p === "/api/config") return send(res, 200, { enabled, supabaseUrl: enabled ? SUPABASE_URL : null, anonKey: enabled ? ANON_KEY : null, interests: INTERESTS, sections: SECTIONS, domains: DOMAINS, email: mailEnabled });
    if (!enabled) throw new HttpError(503, "Community features are not set up yet.");

    if (isInboxRoute(p)) return send(res, 200, await handleInbox(req, p, m, { readBody: () => readBody(req), origin: url.origin }));

    // ---- profile
    // ---- create account: done here with the admin API, already confirmed, so Supabase sends no email
    if (p === "/api/signup" && m === "POST") {
      const ip = req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.socket.remoteAddress || "";
      const now = Date.now(), hits = (signupHits.get(ip) || []).filter((t) => now - t < 10 * 60e3);
      if (hits.length >= 10) throw new HttpError(429, "Too many attempts. Please wait a few minutes and try again.");
      signupHits.set(ip, [...hits, now]);
      if (signupHits.size > 5000) signupHits.delete(signupHits.keys().next().value);

      const b = await readBody(req);
      const email = clip(b.email, 120).toLowerCase(), password = String(b.password ?? ""), name = clip(b.name, 60);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, "Please enter your work email address.");
      if (DOMAINS.length && !DOMAINS.some((d) => email.endsWith("@" + d))) throw new HttpError(403, `Please use your ${DOMAINS.map((d) => "@" + d).join(" or ")} email.`);
      if (!name) throw new HttpError(400, "Please enter your name.");
      if (password.length < 8 || password.length > 72) throw new HttpError(400, "Your password needs 8 to 72 characters.");
      const { error } = await db.auth.admin.createUser({
        email, password, email_confirm: true,
        user_metadata: {
          full_name: name,
          dept: clip(b.dept, 60),
          role: ROLES.includes(b.role) ? b.role : "all",
          interests: list(b.interests, INTERESTS, INTERESTS.length),
          hidden_sections: list(b.hiddenSections, SECTIONS, SECTIONS.length),
        },
      });
      if (error) {
        if (/already|registered|exists/i.test(error.message)) throw new HttpError(409, 'An account with this email already exists. Sign in instead.');
        if (/password/i.test(error.message)) throw new HttpError(400, error.message);
        console.error("signup:", error.message);
        throw new HttpError(500, "Couldn't create the account. Please try again.");
      }
      return send(res, 200, { ok: true });
    }

    if (p === "/api/me" && m === "GET") {
      const u = await getUser(req);
      return send(res, 200, u ? publicProfile(u) : null);
    }
    if (p === "/api/me" && m === "PUT") {
      const u = await requireUser(req), b = await readBody(req);
      const patch = { onboarded: true };
      if ("name" in b && clip(b.name, 60)) patch.name = clip(b.name, 60);
      if ("dept" in b) patch.dept = clip(b.dept, 60);
      if (ROLES.includes(b.role)) patch.role = b.role;
      if ("interests" in b) patch.interests = list(b.interests, INTERESTS, INTERESTS.length);
      if ("hiddenSections" in b) patch.hidden_sections = list(b.hiddenSections, SECTIONS, SECTIONS.length);
      const row = await q(db.from("profiles").update(patch).eq("id", u.id).select("*").single());
      return send(res, 200, publicProfile(row));
    }

    // ---- leaderboard
    if (p === "/api/leaderboard") {
      const recent = url.searchParams.get("range") !== "all";
      const [stats, cur, emp] = await Promise.all([statsMap(), curatedTools(), q(db.from("tools").select("*, owner:profiles(id, name, dept)").eq("status", "live"))]);
      const k = (s, f) => (s ? s[recent ? f + "_30d" : f] : 0) || 0;
      const all = [...cur.values(), ...emp.map((t) => ({ ...shapeTool(t), dept: t.owner?.dept || "" }))].map((t) => {
        const s = stats[t.id];
        const likes = k(s, "likes"), views = k(s, "views"), comments = k(s, "comments");
        return { id: t.id, name: t.name, url: t.url, kind: t.kind, owner: t.kind === "curated" ? null : t.owner, ownerId: t.ownerId || null, dept: t.dept || "", likes, views, comments, score: likes * 3 + comments * 2 + views };
      });
      const builders = new Map();
      for (const t of all.filter((t) => t.ownerId)) {
        const b = builders.get(t.ownerId) || { id: t.ownerId, name: t.owner, dept: t.dept, tools: 0, likes: 0, views: 0, comments: 0, score: 0 };
        b.tools++; b.likes += t.likes; b.views += t.views; b.comments += t.comments; b.score += t.score;
        builders.set(t.ownerId, b);
      }
      const top = (arr, f) => arr.filter((x) => x[f] > 0).sort((a, b) => b[f] - a[f] || b.score - a.score).slice(0, 20);
      return send(res, 200, {
        range: recent ? "30d" : "all",
        tools: top(all, "score"),
        viewed: top(all, "views"),
        builders: top([...builders.values()], "score"),
        community: top(all.filter((t) => t.kind !== "curated"), "score"),
      });
    }

    // ---- comments (delete)
    const cm = p.match(/^\/api\/comments\/(\d+)$/);
    if (cm && m === "DELETE") {
      const u = await requireUser(req);
      const c = await q(db.from("comments").select("*").eq("id", cm[1]).maybeSingle());
      if (!c || c.deleted) throw new HttpError(404, "Comment not found.");
      if (c.user_id !== u.id && !u.is_admin) throw new HttpError(403, "You can only delete your own comments.");
      await q(db.from("comments").update({ deleted: true }).eq("id", c.id));
      return send(res, 200, { ok: true });
    }

    // ---- tools collection
    if (p === "/api/tools" && m === "GET") {
      const u = await getUser(req);
      let query = db.from("tools").select("*, owner:profiles(id, name)").order("created_at", { ascending: false });
      if (!u?.is_admin) query = u ? query.or(`status.eq.live,owner_id.eq.${u.id}`) : query.eq("status", "live");
      const [rows, stats, likes, prefs] = await Promise.all([
        q(query),
        statsMap(),
        u ? q(db.from("likes").select("tool_id").eq("user_id", u.id)) : [],
        u ? q(db.from("tool_prefs").select("tool_id, pref").eq("user_id", u.id)) : [],
      ]);
      return send(res, 200, {
        tools: rows.map(shapeTool),
        stats: Object.fromEntries(Object.entries(stats).map(([id, s]) => [id, { likes: s.likes, views: s.views, comments: s.comments }])),
        liked: likes.map((l) => l.tool_id),
        prefs: Object.fromEntries(prefs.map((x) => [x.tool_id, x.pref])),
      });
    }
    if (p === "/api/tools" && m === "POST") {
      const u = await requireUser(req);
      const input = toolInput(await readBody(req));
      const mine = await q(db.from("tools").select("id", { count: "exact", head: false }).eq("owner_id", u.id));
      if (mine.length >= 50) throw new HttpError(400, "You've shared 50 tools, which is the limit for now.");
      const row = await q(db.from("tools").insert({ ...input, owner_id: u.id }).select("*, owner:profiles(id, name)").single());
      await notifyNewTool(u, row);
      return send(res, 200, shapeTool(row));
    }

    // ---- single tool
    const tm = p.match(/^\/api\/tools\/([a-z0-9-]{1,90})(?:\/(like|pref|view|comments))?$/);
    if (!tm) throw new HttpError(404, "Not found.");
    const [, id, action] = tm;

    if (!action && m === "PATCH") {
      const u = await requireUser(req), b = await readBody(req);
      const t = await findTool(id);
      if (t.kind === "curated") throw new HttpError(400, "Curated tools are edited in lib/content.js.");
      if (!canEdit(u, t)) throw new HttpError(403, "Only the person who shared this tool (or an admin) can change it.");
      const patch = toolInput(b, true);
      if ("status" in b) {
        if (!u.is_admin) throw new HttpError(403, "Only admins can hide tools.");
        if (["live", "hidden"].includes(b.status)) patch.status = b.status;
      }
      const row = await q(db.from("tools").update(patch).eq("id", id).select("*, owner:profiles(id, name)").single());
      return send(res, 200, shapeTool(row));
    }
    if (!action && m === "DELETE") {
      const u = await requireUser(req);
      const t = await findTool(id);
      if (t.kind === "curated") throw new HttpError(400, "Curated tools are removed in lib/content.js.");
      if (!canEdit(u, t)) throw new HttpError(403, "Only the person who shared this tool (or an admin) can delete it.");
      await q(db.from("tools").delete().eq("id", id));
      await Promise.all(["likes", "views", "comments", "tool_prefs"].map((tb) => q(db.from(tb).delete().eq("tool_id", id))));
      return send(res, 200, { ok: true });
    }

    if (action === "comments" && m === "GET") {
      const u = await getUser(req);
      if (u) await findVisibleTool(id, u); else { const t = await findTool(id); if (t.status === "hidden") throw new HttpError(404, "Tool not found."); }
      const rows = await q(db.from("comments").select("id, text, created_at, user_id, author:profiles(name)").eq("tool_id", id).eq("deleted", false).order("created_at").limit(200));
      return send(res, 200, rows.map((c) => ({ id: c.id, text: c.text, at: c.created_at, name: c.author?.name || "Former colleague", mine: !!u && (c.user_id === u.id || u.is_admin) })));
    }
    if (action === "comments" && m === "POST") {
      const u = await requireUser(req), b = await readBody(req);
      await findVisibleTool(id, u);
      const text = clip(b.text, 500);
      if (!text) throw new HttpError(400, "Comment is empty.");
      const c = await q(db.from("comments").insert({ tool_id: id, user_id: u.id, text }).select("id, text, created_at").single());
      return send(res, 200, { id: c.id, text: c.text, at: c.created_at, name: u.name, mine: true });
    }
    if (action === "like" && (m === "POST" || m === "DELETE")) {
      const u = await requireUser(req);
      await findVisibleTool(id, u);
      if (m === "POST") await q(db.from("likes").upsert({ user_id: u.id, tool_id: id }, { onConflict: "user_id,tool_id", ignoreDuplicates: true }));
      else await q(db.from("likes").delete().eq("user_id", u.id).eq("tool_id", id));
      const { count } = await db.from("likes").select("*", { count: "exact", head: true }).eq("tool_id", id);
      return send(res, 200, { liked: m === "POST", likes: count ?? 0 });
    }
    if (action === "pref" && (m === "PUT" || m === "DELETE")) {
      const u = await requireUser(req);
      if (m === "PUT") {
        const { pref } = await readBody(req);
        if (!["pinned", "hidden"].includes(pref)) throw new HttpError(400, "pref must be pinned or hidden.");
        await findTool(id);
        await q(db.from("tool_prefs").upsert({ user_id: u.id, tool_id: id, pref }, { onConflict: "user_id,tool_id" }));
        return send(res, 200, { pref });
      }
      await q(db.from("tool_prefs").delete().eq("user_id", u.id).eq("tool_id", id));
      return send(res, 200, { pref: null });
    }
    if (action === "view" && m === "POST") {
      const u = await getUser(req);
      if (!u) return send(res, 200, { counted: false }); // signed-out visits aren't counted
      await findVisibleTool(id, u);
      await q(db.from("views").upsert({ tool_id: id, user_id: u.id, day: new Date().toISOString().slice(0, 10) }, { onConflict: "tool_id,user_id,day", ignoreDuplicates: true }));
      return send(res, 200, { counted: true });
    }
    throw new HttpError(405, "Method not allowed.");
  } catch (err) {
    if (err instanceof HttpError) return send(res, err.code, { error: err.message });
    console.error("community:", err);
    return send(res, 500, { error: "Something went wrong. Please try again." });
  }
}
