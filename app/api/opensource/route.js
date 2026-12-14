import { getOpenSource } from "@/lib/opensource";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const o = await getOpenSource();
  const ttl = o.items.some((i) => !i.stars) ? 3600 : 43200;
  return Response.json(o, { headers: { "Cache-Control": `public, s-maxage=${ttl}, stale-while-revalidate=86400` } });
}
