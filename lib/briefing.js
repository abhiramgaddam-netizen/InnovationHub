import { db, enabled } from "./db.js";
import { get } from "./news.js";
// ---------------------------------------------------------------- AI briefing
function digestForPrompt(data, compact = false) {
  // compact = smaller prompt so it fits free-tier rate limits on open-model hosts
  const top = data.news.slice(0, compact ? 30 : 45).map((n, i) => `${i + 1}. [${n.category}] ${n.title} (${n.source}${n.companies.length ? "; " + n.companies.join(", ") : ""}) ${n.url}\n   ${n.summary.slice(0, compact ? 110 : 180)}`);
  const models = data.models.slice(0, 12).map((m) => `- ${m.title} (${m.task}, ${m.metric} likes)`);
  const repos = data.repos.slice(0, 10).map((r) => `- ${r.title}: ${r.summary.slice(0, 120)} (${r.metric} stars)`);
  return `TOP NEWS:\n${top.join("\n")}\n\nTRENDING MODELS ON HUGGING FACE:\n${models.join("\n")}\n\nNEW TRENDING GITHUB REPOS:\n${repos.join("\n")}`;
}

function fallbackBriefing(data) {
  const pick = (cat, n) => data.news.filter((x) => x.category === cat).slice(0, n);
  const line = (x) => `- **${x.title}** — ${x.source}`;
  const md = [
    `## Headlines this week`,
    ...data.news.slice(0, 5).map(line),
    ``,
    `## New models`,
    ...pick("Models", 4).map(line),
    ...data.models.slice(0, 4).map((m) => `- **${m.title}** — trending on Hugging Face (${m.task})`),
    ``,
    `## New tools & products`,
    ...pick("Tools", 4).map(line),
    ...data.repos.slice(0, 3).map((r) => `- **${r.title}** — ${r.summary.slice(0, 90)} (${r.metric}★ on GitHub)`),
    ``,
    `## Business & policy`,
    ...[...pick("Business", 3), ...pick("Policy", 2)].map(line),
    ``,
    `## Discussion points for the team`,
    `- Which of these tools could we pilot in the next sprint?`,
    `- Are any of the new models cheaper or better for our current use cases?`,
    `- Anything here that affects our customers or our compliance posture?`,
  ].join("\n");
  return { markdown: md, generatedBy: "heuristic", generatedAt: new Date().toISOString() };
}

const SYSTEM_PROMPT =
  "You are the analyst behind the 'Tecnics AI Innovation Hub', an internal AI news hub for everyone at Tecnics (developers, management, marketing, sales). " +
  "Write crisp, skimmable Markdown for a business + engineering audience. Only use facts present in the provided items; do not invent releases. " +
  "Use these sections exactly: '## TL;DR' (3 bullets), '## Biggest stories', '## New models', '## New tools & products', '## Research to watch', '## Business & policy', '## What this means for us' (concrete opportunities, risks, and 3 suggested experiments). " +
  "Keep each bullet to one or two sentences and bold the product/model name. Link sources inline as [source](url) where helpful. Output only the Markdown briefing.";

const userPrompt = (data, ctx, compact) =>
  `Today is ${new Date().toDateString()}.${ctx ? ` Our company context: ${ctx}.` : ""}\n\nHere is what AI Radar collected:\n\n${digestForPrompt(data, compact)}`;

// Open-source models via any OpenAI-compatible API. Configure in .env (see .env.example).
const PRESETS = {
  groq: { base: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile", label: "Groq" },
  openrouter: { base: "https://openrouter.ai/api/v1", model: "meta-llama/llama-3.3-70b-instruct:free", label: "OpenRouter" },
  together: { base: "https://api.together.xyz/v1", model: "meta-llama/Llama-3.3-70B-Instruct-Turbo", label: "Together AI" },
  ollama: { base: "http://localhost:11434/v1", model: "", label: "Ollama (local)" },
  custom: { base: "", model: "", label: "Custom" },
};

async function firstOllamaModel(base) {
  try {
    const tags = await get(base.replace(/\/v1$/, "") + "/api/tags", { json: true, timeout: 1500 });
    return tags.models?.[0]?.name || "";
  } catch {
    return "";
  }
}

export async function detectLLM() {
  const env = process.env;
  const name = (env.LLM_PROVIDER || "").toLowerCase();
  if (name || env.LLM_BASE_URL || env.LLM_API_KEY) {
    const p = PRESETS[name] || PRESETS.custom;
    const cfg = { kind: "openai", label: p.label, base: (env.LLM_BASE_URL || p.base).replace(/\/$/, ""), model: env.LLM_MODEL || p.model, key: env.LLM_API_KEY || "" };
    if (name === "ollama" && !cfg.model) cfg.model = await firstOllamaModel(cfg.base);
    return cfg.base && cfg.model ? cfg : null;
  }
  // nothing configured: try a local Ollama, then Claude
  const local = await firstOllamaModel(PRESETS.ollama.base);
  if (local) return { kind: "openai", label: PRESETS.ollama.label, base: PRESETS.ollama.base, model: local, key: "" };
  if (env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN) return { kind: "claude", label: "Claude", model: "claude-opus-5-5" };
  return null;
}

async function openaiCompatBriefing(cfg, data, ctx) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 180000);
  try {
    const res = await fetch(cfg.base + "/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", ...(cfg.key ? { Authorization: "Bearer " + cfg.key } : {}), "X-Title": "AI Radar" },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.4,
        max_tokens: 2500,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt(data, ctx, true) },
        ],
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error?.message || `HTTP ${res.status}`);
    const text = (body.choices?.[0]?.message?.content || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim(); // strip reasoning-model thoughts
    if (!text) throw new Error("empty response from model");
    return text;
  } finally {
    clearTimeout(t);
  }
}

async function claudeBriefing(data, ctx) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic(); // ANTHROPIC_API_KEY or `ant auth login`
  const response = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: "medium" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt(data, ctx, false) }],
  });
  if (response.stop_reason === "refusal") throw new Error("model declined");
  return response.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
}

export async function aiBriefing(data, companyContext) {
  const cfg = await detectLLM();
  if (!cfg) return { ...fallbackBriefing(data), note: "No AI model configured - add one in the environment variables (see .env.example) for an AI-written briefing." };
  try {
    const markdown = cfg.kind === "claude" ? await claudeBriefing(data, companyContext) : await openaiCompatBriefing(cfg, data, companyContext);
    return { markdown, generatedBy: `${cfg.label} · ${cfg.model}`, generatedAt: new Date().toISOString() };
  } catch (err) {
    console.warn(`AI briefing via ${cfg.label} failed:`, err.message);
    return { ...fallbackBriefing(data), note: `${cfg.label} (${cfg.model}) failed: ${err.message} - showing auto-generated briefing.` };
  }
}

// ---------------------------------------------------------------- saved digest
// Stored in Supabase so everyone sees the same one; falls back to memory if the table isn't there.
let memory = null;

export async function loadBriefing() {
  if (enabled) {
    const { data } = await db.from("app_cache").select("value").eq("key", "briefing").maybeSingle();
    if (data?.value) return data.value;
  }
  return memory;
}

export async function saveBriefing(brief) {
  memory = brief;
  if (!enabled) return;
  const { error } = await db.from("app_cache").upsert({ key: "briefing", value: brief }, { onConflict: "key" });
  if (error) console.warn("Digest not saved (run db/migrations/003_app_cache.sql):", error.message);
}
