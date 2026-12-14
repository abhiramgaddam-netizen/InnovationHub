// Email through Brevo's API (free: 300 a day). Off until BREVO_API_KEY and MAIL_FROM are set.
// MAIL_FROM must be a sender verified in Brevo. The colleague's name is shown as the sender and replies
// go to their own address; sending *from* their address would be rejected or marked as spoofed.
const KEY = process.env.BREVO_API_KEY, FROM = process.env.MAIL_FROM;
export const mailEnabled = Boolean(KEY && FROM);
console.log("mailEnabled", mailEnabled, "from", FROM, "key", KEY ? "set" : "not set");

const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const oneLine = (s) => String(s).replace(/\s+/g, " ").trim();

// Sends one separate email per person. Returns "" when fine, otherwise a short reason.
export async function sendMail({ from, to, subject, lines, quote, link }) {
  if (!mailEnabled) return "Email isn't set up yet.";
  if (!to.length) return "";
  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:auto;color:#121521;line-height:1.55">
    ${lines.map((l) => `<p>${esc(l)}</p>`).join("")}
    ${quote ? `<blockquote style="margin:16px 0;padding:10px 14px;border-left:3px solid #6366f1;background:#f5f6ff;white-space:pre-wrap">${esc(quote)}</blockquote>` : ""}
    <p><a href="${esc(link)}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600">Open in the AI Innovation Hub</a></p>
    <p style="font-size:12px;color:#8b92a5">Sent by ${esc(from.name)} (${esc(from.email)}) through the Tecnics AI Innovation Hub. Turn these emails off under the bell in the hub.</p></div>`;
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      signal: AbortSignal.timeout(15000),
      headers: { "api-key": KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { name: oneLine(`${from.name} via AI Hub`).slice(0, 70), email: FROM },
        replyTo: { name: oneLine(from.name), email: from.email },
        subject: oneLine(subject).slice(0, 200),
        htmlContent: html,
        messageVersions: to.map((p) => ({ to: [{ email: p.email, name: oneLine(p.name) || p.email }] })),
      }),
    });
    if (r.ok) return "";
    const j = await r.json().catch(() => ({}));
    console.error("mail:", r.status, j.message);
    return "The email service refused the message.";
  } catch (e) {
    console.error("mail:", e.message);
    return "The email service couldn't be reached.";
  }
}
