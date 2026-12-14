// LMArena publishes its official leaderboard (updated weekly) as a public Hugging Face dataset.
// OpenRouter's public model list gives the newest releases with prices.
// Artificial Analysis needs a free API key (ARTIFICIAL_ANALYSIS_API_KEY).
import { get } from "./news.js";

const BENCH_TTL_MS = 6 * 3600e3;
let bench = null, inflight = null;

const ARENA_BOARDS = [
  { id: "text", label: "Chat & writing", icon: "💬", about: "Which model people prefer for everyday questions, writing and reasoning." },
  { id: "webdev", label: "Coding", icon: "💻", about: "Which model builds the best working web apps from a prompt." },
  { id: "agent", label: "Agents", icon: "🤖", about: "How well models complete real multi-step agent tasks (success score)." },
  { id: "vision", label: "Vision", icon: "👁️", about: "Understanding images, screenshots, charts and documents." },
  { id: "text_to_image", label: "Image generation", icon: "🎨", about: "Best image generators, as judged by people." },
  { id: "text_to_video", label: "Video generation", icon: "🎬", about: "Best video generators, as judged by people." },
];

async function fetchArenaBoard(b) {
  const j = await get(`https://datasets-server.huggingface.co/rows?dataset=lmarena-ai/leaderboard-dataset&config=${b.id}&split=latest&offset=0&length=100`, { json: true, timeout: 20000 });
  const rows = (j.rows || []).map((r) => r.row).filter((r) => !r.category || r.category === "overall");
  rows.sort((a, c) => (a.rank ?? 999) - (c.rank ?? 999));
  return {
    ...b,
    published: rows.map((r) => r.leaderboard_publish_date).filter(Boolean).sort().pop() || null,
    kind: rows[0] && rows[0].rating == null && rows[0].score != null ? "score" : "rating",
    top: rows.slice(0, 10).map((r) => ({
      rank: r.rank,
      model: r.model_name,
      org: r.organization || "",
      license: r.license || "",
      value: r.rating ?? r.score ?? null,
      votes: r.vote_count ?? r.session_count ?? null,
      cost: r.cost_per_task_p50 ?? null,
    })),
  };
}

async function fetchArena() {
  const res = await Promise.allSettled(ARENA_BOARDS.map(fetchArenaBoard));
  const boards = res.filter((r) => r.status === "fulfilled" && r.value.top.length).map((r) => r.value);
  if (!boards.length) throw new Error("LMArena unavailable");
  return boards;
}

const MAJOR_LABS = /^(openai|anthropic|google|meta-llama|mistralai|x-ai|deepseek|qwen|moonshotai|z-ai|minimax|amazon|microsoft|nvidia|cohere|baidu|tencent|bytedance|ai21|inception|perplexity)\//;
async function fetchNewestModels() {
  const j = await get("https://openrouter.ai/api/v1/models", { json: true, timeout: 20000 });
  const perM = (v) => (v == null || isNaN(+v) ? null : +v * 1e6);
  return (j.data || [])
    .filter((m) => MAJOR_LABS.test(m.id) && !m.id.includes(":free") && !/batch/i.test(m.id + " " + m.name)) // batch = same model, discounted
    .sort((a, b) => b.created - a.created)
    .slice(0, 12)
    .map((m) => ({ id: m.id, name: m.name, created: new Date(m.created * 1000).toISOString(), context: m.context_length, input: perM(m.pricing?.prompt), output: perM(m.pricing?.completion), url: `https://openrouter.ai/${m.id}` }));
}

async function fetchArtificialAnalysis() {
  const key = process.env.ARTIFICIAL_ANALYSIS_API_KEY;
  if (!key) return null;
  const j = await get("https://artificialanalysis.ai/api/v2/data/llms/models", { json: true, headers: { "x-api-key": key } });
  const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);
  return (j.data || [])
    .map((m) => ({
      name: m.name,
      creator: m.model_creator?.name || "",
      intelligence: num(m.evaluations?.artificial_analysis_intelligence_index),
      coding: num(m.evaluations?.artificial_analysis_coding_index),
      price: num(m.pricing?.price_1m_blended_3_to_1),
      speed: num(m.median_output_tokens_per_second),
    }))
    .filter((m) => m.intelligence != null)
    .sort((a, b) => b.intelligence - a.intelligence)
    .slice(0, 15);
}

async function refresh() {
  const [arena, newest, aa] = await Promise.allSettled([fetchArena(), fetchNewestModels(), fetchArtificialAnalysis()]);
  bench = {
    updatedAt: new Date().toISOString(),
    arena: arena.status === "fulfilled" ? arena.value : bench?.arena || null,
    newest: newest.status === "fulfilled" ? newest.value : bench?.newest || null,
    aa: aa.status === "fulfilled" ? aa.value : bench?.aa || null,
    aaError: aa.status === "rejected" ? aa.reason.message : null,
  };
  return bench;
}

export async function getBenchmarks() {
  if (bench?.arena && Date.now() - new Date(bench.updatedAt) < BENCH_TTL_MS) return bench;
  return (inflight ||= refresh().finally(() => (inflight = null)));
}
