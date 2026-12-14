import { detectLLM } from "@/lib/briefing";

export const dynamic = "force-dynamic";

export async function GET() {
  const c = await detectLLM();
  return Response.json(c ? { label: c.label, model: c.model } : null);
}
