import { getBenchmarks } from "@/lib/benchmarks";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const b = await getBenchmarks();
  return Response.json(b, { headers: { "Cache-Control": b.arena ? "public, s-maxage=21600, stale-while-revalidate=86400" : "no-store" } });
}
