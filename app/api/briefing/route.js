import { aiBriefing, loadBriefing, saveBriefing } from "@/lib/briefing";
import { getData } from "@/lib/news";
import { enabled, requireUser, HttpError } from "@/lib/db";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // AI models can take a while

export async function GET() {
  return Response.json(await loadBriefing());
}

export async function POST(request) {
  try {
    // writing a digest spends AI credits, so it needs a signed-in person
    if (enabled) await requireUser({ headers: Object.fromEntries(request.headers) });
    const { context } = await request.json().catch(() => ({}));
    const brief = await aiBriefing(await getData(false), String(context || "").slice(0, 300));
    await saveBriefing(brief);
    return Response.json(brief);
  } catch (err) {
    if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.code });
    console.error("briefing:", err);
    return Response.json({ error: "Couldn't generate the digest." }, { status: 500 });
  }
}
