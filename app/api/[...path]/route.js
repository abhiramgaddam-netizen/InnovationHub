// Accounts and community API (/api/config, /api/signup, /api/me, /api/tools..., /api/comments..., /api/leaderboard).
// The logic lives in lib/community.js; this adapts it to Next's Request/Response.
import { handleCommunity, isCommunityRoute } from "@/lib/community";

export const dynamic = "force-dynamic";

async function handle(request) {
  const url = new URL(request.url);
  if (!isCommunityRoute(url.pathname)) return Response.json({ error: "Not found." }, { status: 404 });
  const req = { method: request.method, headers: Object.fromEntries(request.headers), socket: {} };
  const readBody = async () => {
    const text = await request.text();
    try { return JSON.parse(text.length > 20000 ? "{}" : text || "{}"); } catch { return {}; } // small JSON bodies only
  };
  const send = (_, status, body) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  return handleCommunity(req, null, url, { send, readBody });
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
