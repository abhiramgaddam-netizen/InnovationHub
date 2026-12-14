// Supabase connection + sign-in check for the community features.
// With SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing, community features are simply switched off
// and the rest of the hub keeps working.
import { createClient } from "@supabase/supabase-js";

const URL_ = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const ANON_KEY = process.env.SUPABASE_ANON_KEY;
export const SUPABASE_URL = URL_;
export const enabled = Boolean(URL_ && SERVICE_KEY && ANON_KEY);

// Service-role client: bypasses row-level security, so it must never leave the server.
export const db = enabled ? createClient(URL_, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

// Only these email domains may sign in (comma-separated). Default: tecnics.com
export const DOMAINS = (process.env.ALLOWED_EMAIL_DOMAINS || "tecnics.com").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);

export const ROLES = ["all", "dev", "mgmt", "mkt", "sales"];
export const INTERESTS = ["coding", "writing", "data", "design", "automation", "agents", "research", "productivity", "video", "voice"];
// sections a person can switch off (Home and Share always stay)
export const SECTIONS = ["news", "tools", "oss", "learn", "prompts", "bench", "digest", "leaderboard"];

export class HttpError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

// Database changes live in db/migrations as numbered files. Each one lists what it adds, so the server
// can tell at startup which ones still need to be run in Supabase (SQL Editor -> paste the file -> Run).
const MIGRATIONS = [
  { file: "db/migrations/001_hidden_sections.sql", table: "profiles", columns: "hidden_sections" },
  { file: "db/migrations/003_app_cache.sql", table: "app_cache", columns: "key,value" },
  { file: "db/migrations/004_notifications_courses.sql", table: "profiles", columns: "muted" },
  { file: "db/migrations/004_notifications_courses.sql", table: "notifications", columns: "link" },
  { file: "db/migrations/004_notifications_courses.sql", table: "course_shares", columns: "due" },
  { file: "db/migrations/004_notifications_courses.sql", table: "course_people", columns: "feedback" },
  { file: "db/migrations/005_share_kind.sql", table: "course_shares", columns: "kind" },
];
const MISSING_COLUMN = /column .* does not exist|could not find the .*(column|table)|relation .* does not exist/i;
// a missing table is recognised by its name, a missing column by table and column
const pendingMigration = (msg) => (MISSING_COLUMN.test(msg) ? MIGRATIONS.find((m) => msg.includes(m.table) && (!/column/i.test(msg) || m.columns.split(",").some((c) => msg.includes(c)))) : null);

const GRANTS_FILE = "db/migrations/002_grants.sql";
const NO_GRANT = /permission denied for (table|view|sequence|schema)/i;

export async function checkSchema() {
  if (!enabled) return;
  const { error: e } = await db.from("profiles").select("id").limit(1);
  if (e && NO_GRANT.test(e.message)) {
    console.warn(`\n  ⚠ The server's key can't use the database tables ("${e.message}").\n    Open Supabase -> SQL Editor, paste ${GRANTS_FILE} and click Run. Then restart the hub.\n`);
    return;
  }
  const told = new Set();
  for (const m of MIGRATIONS) {
    if (told.has(m.file)) continue;
    const { error } = await db.from(m.table).select(m.columns).limit(1);
    if (error && MISSING_COLUMN.test(error.message)) {
      told.add(m.file);
      console.warn(`\n  ⚠ Database update needed: open Supabase -> SQL Editor, paste ${m.file} and click Run. Then restart the hub.\n`);
    }
  }
}

// Unwrap a supabase-js result, throwing on error
export async function q(promise) {
  const { data, error } = await promise;
  if (error) {
    if (NO_GRANT.test(error.message)) throw new HttpError(503, `The database isn't set up for the hub yet. Ask the admin to run ${GRANTS_FILE} in Supabase (SQL Editor).`);
    const m = pendingMigration(error.message);
    if (m) throw new HttpError(503, `The database needs an update. Ask the admin to run ${m.file} in Supabase (SQL Editor).`);
    throw new Error(error.message);
  }
  return data;
}

const tokenCache = new Map(); // access token -> { userId, exp }
const TOKEN_TTL = 5 * 60e3;

async function loadProfile(user) {
  let p = await q(db.from("profiles").select("*").eq("id", user.id).maybeSingle());
  if (!p) {
    // first sign-in: create the profile; name guessed from the email (first_last@ -> First Last)
    const m = user.user_metadata || {};
    const email = (user.email || m.email || "").toLowerCase();
    const guess = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    const name = String(m.full_name || m.name || guess || "").slice(0, 60);
    const row = { id: user.id, email, name };
    // choices made on the "Create account" form arrive in the sign-up metadata
    if (ROLES.includes(m.role)) {
      const pick = (v, allowed) => (Array.isArray(v) ? [...new Set(v.map(String).filter((x) => allowed.includes(x)))] : []);
      Object.assign(row, {
        role: m.role,
        dept: String(m.dept || "").trim().slice(0, 60),
        interests: pick(m.interests, INTERESTS),
        hidden_sections: pick(m.hidden_sections, SECTIONS),
        onboarded: true,
      });
    }
    const save = (r) => db.from("profiles").upsert(r, { onConflict: "id" }).select("*").single();
    let res = await save(row);
    // database not updated yet: still let them in, just without the section choices
    if (res.error && pendingMigration(res.error.message)) {
      delete row.hidden_sections;
      res = await save(row);
    }
    p = await q(Promise.resolve(res));
  }
  return p;
}

// Returns the signed-in profile, or null if the request has no (valid) token.
export async function getUser(req) {
  if (!enabled) return null;
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  let hit = tokenCache.get(token);
  if (!hit || hit.exp < Date.now()) {
    const { data, error } = await db.auth.getUser(token);
    if (error || !data?.user) { tokenCache.delete(token); return null; }
    const email = (data.user.email || "").toLowerCase();
    if (DOMAINS.length && !DOMAINS.some((d) => email.endsWith("@" + d))) throw new HttpError(403, "Please sign in with your company account.");
    hit = { user: data.user, exp: Date.now() + TOKEN_TTL };
    tokenCache.set(token, hit);
    if (tokenCache.size > 2000) tokenCache.delete(tokenCache.keys().next().value);
  }
  return loadProfile(hit.user);
}

export async function requireUser(req) {
  if (!enabled) throw new HttpError(503, "Community features are not set up yet.");
  const u = await getUser(req);
  if (!u) throw new HttpError(401, "Please sign in first.");
  return u;
}
