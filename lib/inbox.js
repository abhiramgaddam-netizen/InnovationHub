// Notifications, the people list, and what colleagues send each other: courses (assigned -> done -> verified),
// and links to tools and agents (nothing to complete or verify).
// Called from lib/community.js for the routes below.
import { db, q, requireUser, HttpError } from "./db.js";
import { mailEnabled, sendMail } from "./mail.js";

export const MUTES = ["tools", "courses", "email"];
const A = { course: "a course", tool: "a tool", agent: "an agent" };
const MAX_PEOPLE = 100, MAX_SHARES_PER_DAY = 30;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const clip = (v, n) => String(v ?? "").trim().slice(0, n);

export const isInboxRoute = (p) => p === "/api/people" || p === "/api/notifications" || /^\/api\/shares(\/|$)/.test(p);

const muted = (person, what) => (person.muted || []).includes(what);
// courses follow the 'courses' switch, tools and agents the 'tools' switch
async function notify(people, type, row) {
  const rows = people.filter((p) => !muted(p, type)).map((p) => ({ ...row, user_id: p.id }));
  if (rows.length) await q(db.from("notifications").insert(rows));
}
const person = (id) => q(db.from("profiles").select("*").eq("id", id).maybeSingle());

// A colleague shared a tool: tell everyone it's relevant to. Never blocks the sharing itself.
export async function notifyNewTool(owner, tool) {
  try {
    const all = await q(db.from("profiles").select("*").neq("id", owner.id).limit(1000));
    const fits = all.filter((p) => !(p.hidden_sections || []).includes("tools") && (p.role === "all" || tool.roles.includes("all") || tool.roles.includes(p.role)));
    await notify(fits, "tools", { kind: "tool", title: `${owner.name} shared a tool: ${tool.name}`, body: tool.description.slice(0, 140), link: "tool:" + tool.id });
  } catch (e) { console.error("notify:", e.message); }
}

export async function handleInbox(req, p, m, { readBody, origin }) {
  const u = await requireUser(req);
  const host = process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : origin);
  const inboxLink = (tab) => `${host.replace(/\/$/, "")}/?inbox=${tab}`;

  if (p === "/api/people" && m === "GET") {
    const rows = await q(db.from("profiles").select("id, name, email, dept, role").neq("id", u.id).order("name").limit(1000));
    return rows;
  }

  // ---- notifications
  if (p === "/api/notifications" && m === "GET") {
    const [items, { count, error }] = await Promise.all([
      q(db.from("notifications").select("id, kind, title, body, link, read, created_at").eq("user_id", u.id).order("id", { ascending: false }).limit(50)),
      db.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", u.id).eq("read", false),
    ]);
    return { items: items.map((n) => ({ ...n, at: n.created_at })), unread: error ? 0 : count || 0, muted: u.muted || [] };
  }
  if (p === "/api/notifications" && m === "PUT") {
    const b = await readBody();
    if (Array.isArray(b.muted)) await q(db.from("profiles").update({ muted: MUTES.filter((x) => b.muted.includes(x)) }).eq("id", u.id).select("id"));
    // only up to the newest one the person has seen, so one arriving meanwhile stays unread
    if (Number.isSafeInteger(b.readUpTo)) await q(db.from("notifications").update({ read: true }).eq("user_id", u.id).eq("read", false).lte("id", b.readUpTo).select("id"));
    return { ok: true };
  }

  // ---- shared with me, and by me
  if (p === "/api/shares" && m === "GET") {
    const [mine, sent] = await Promise.all([
      q(db.from("course_people").select("*").eq("user_id", u.id).order("share_id", { ascending: false }).limit(100)),
      q(db.from("course_shares").select("*").eq("sender_id", u.id).order("id", { ascending: false }).limit(100)),
    ]);
    const [got, progress] = await Promise.all([
      mine.length ? q(db.from("course_shares").select("*").in("id", mine.map((x) => x.share_id))) : [],
      sent.length ? q(db.from("course_people").select("*").in("share_id", sent.map((x) => x.id))) : [],
    ]);
    const ids = [...new Set([...got.map((s) => s.sender_id), ...progress.map((x) => x.user_id)])];
    const names = new Map();
    for (let i = 0; i < ids.length; i += 100) for (const x of await q(db.from("profiles").select("id, name").in("id", ids.slice(i, i + 100)))) names.set(x.id, x.name);
    const shape = (s) => ({ id: s.id, kind: s.kind || "course", title: s.title, url: s.url, message: s.message, due: s.due, at: s.created_at });
    const state = (x) => ({ status: x.status, note: x.note, feedback: x.feedback, doneAt: x.done_at, verifiedAt: x.verified_at });
    const byId = new Map(got.map((s) => [s.id, s]));
    return {
      received: mine.filter((x) => byId.has(x.share_id)).map((x) => ({ ...shape(byId.get(x.share_id)), from: names.get(byId.get(x.share_id).sender_id) || "Colleague", ...state(x) })),
      sent: sent.map((s) => ({ ...shape(s), people: progress.filter((x) => x.share_id === s.id).map((x) => ({ id: x.user_id, name: names.get(x.user_id) || "Colleague", ...state(x) })) })),
    };
  }

  if (p === "/api/shares" && m === "POST") {
    const b = await readBody();
    const kind = Object.hasOwn(A, b.kind) ? b.kind : "course", course = kind === "course";
    const title = clip(b.title, 150), url = clip(b.url, 300), message = clip(b.message, 500);
    if (!title) throw new HttpError(400, "Please give it a name.");
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(url)) throw new HttpError(400, "The link must start with http:// or https://");
    const due = (course && b.due) || null;
    if (due && (!/^\d{4}-\d{2}-\d{2}$/.test(due) || isNaN(new Date(due)))) throw new HttpError(400, "Please pick a valid date.");
    const ids = [...new Set((Array.isArray(b.people) ? b.people : []).map(String))].filter((x) => UUID.test(x) && x !== u.id);
    if (!ids.length) throw new HttpError(400, "Pick at least one colleague.");
    if (ids.length > MAX_PEOPLE) throw new HttpError(400, `You can share with up to ${MAX_PEOPLE} people at a time.`);
    const recent = await q(db.from("course_shares").select("id").eq("sender_id", u.id).gt("created_at", new Date(Date.now() - 86400e3).toISOString()));
    if (recent.length >= MAX_SHARES_PER_DAY) throw new HttpError(429, "You've shared a lot today. Please try again tomorrow.");
    const people = await q(db.from("profiles").select("*").in("id", ids));
    if (!people.length) throw new HttpError(400, "Those colleagues no longer have an account.");

    const share = await q(db.from("course_shares").insert({ sender_id: u.id, title, url, message, due, email: Boolean(b.email) && mailEnabled, ...(!course && { kind }) }).select("*").single());
    try {
      await q(db.from("course_people").insert(people.map((x) => ({ share_id: share.id, user_id: x.id }))).select("user_id"));
    } catch (e) {
      await db.from("course_shares").delete().eq("id", share.id); // don't leave a share with nobody in it
      throw e;
    }
    const subject = `${u.name} shared ${A[kind]} with you: ${title}`;
    await notify(people, course ? "courses" : "tools", { kind, title: subject, body: [message, due && `Due ${due}`].filter(Boolean).join(" · "), link: "received" });

    const to = people.filter((x) => !muted(x, "email"));
    const mailError = share.email ? await sendMail({
      from: u, to, subject,
      lines: course
        ? [`${u.name} would like you to take this course: ${title}`, ...(due ? [`Please finish it by ${due}.`] : []), "When you're done, mark it as completed in the hub so it can be verified."]
        : [`${u.name} thinks this ${kind} could help you: ${title}`],
      quote: message, link: inboxLink("received"),
    }) : "";
    return { ok: true, people: people.length, emailed: share.email && !mailError ? to.length : 0, mailError };
  }

  const route = p.match(/^\/api\/shares\/(\d{1,15})(?:\/(done|review))?$/);
  if (!route) throw new HttpError(404, "Not found.");
  const id = +route[1], action = route[2];
  const share = await q(db.from("course_shares").select("*").eq("id", id).maybeSingle());
  if (!share) throw new HttpError(404, "This was removed by the person who shared it.");

  if (action && (share.kind || "course") !== "course") throw new HttpError(400, "Only courses can be completed and verified.");

  // the colleague finished it: the sender is asked to verify
  if (action === "done" && m === "POST") {
    const note = clip((await readBody()).note, 500);
    const rows = await q(db.from("course_people").update({ status: "done", note, done_at: new Date().toISOString() }).eq("share_id", id).eq("user_id", u.id).eq("status", "assigned").select("user_id"));
    if (!rows.length) throw new HttpError(409, "This course isn't waiting for you. Please refresh.");
    const sender = await person(share.sender_id);
    if (sender) {
      await notify([sender], "courses", { kind: "done", title: `${u.name} completed ${share.title}`, body: note || "Please check and verify it.", link: "sent" });
      if (share.email && !muted(sender, "email")) await sendMail({ from: u, to: [sender], subject: `${u.name} completed ${share.title}`, lines: [`${u.name} marked "${share.title}" as completed. Please verify it in the hub.`], quote: note, link: inboxLink("sent") });
    }
    return { ok: true };
  }

  if (share.sender_id !== u.id) throw new HttpError(403, "Only the person who shared this can do that.");

  // the sender verifies it, or sends it back
  if (action === "review" && m === "POST") {
    const b = await readBody(), ok = b.ok === true, feedback = clip(b.feedback, 500);
    if (!UUID.test(String(b.userId))) throw new HttpError(400, "Unknown colleague.");
    const patch = ok ? { status: "verified", feedback, verified_at: new Date().toISOString() } : { status: "assigned", feedback, done_at: null };
    const rows = await q(db.from("course_people").update(patch).eq("share_id", id).eq("user_id", b.userId).eq("status", "done").select("user_id"));
    if (!rows.length) throw new HttpError(409, "This one isn't waiting for verification. Please refresh.");
    const who = await person(b.userId);
    if (who) {
      const title = ok ? `${u.name} verified your course: ${share.title}` : `${u.name} sent back your course: ${share.title}`;
      await notify([who], "courses", { kind: ok ? "verified" : "returned", title, body: feedback, link: "received" });
      if (share.email && !muted(who, "email")) await sendMail({ from: u, to: [who], subject: title, lines: [title + "."], quote: feedback, link: inboxLink("received") });
    }
    return { ok: true };
  }
  if (!action && m === "DELETE") {
    await q(db.from("course_shares").delete().eq("id", id).select("id"));
    return { ok: true };
  }
  throw new HttpError(405, "Method not allowed.");
}
