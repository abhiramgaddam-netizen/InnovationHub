// News collectors: public feeds and APIs, cleaned, de-duplicated and ranked.
const CACHE_TTL_MS = 15 * 60 * 1000;
const UA = "Mozilla/5.0 (AI-Radar news aggregator)";
// ---------------------------------------------------------------- sources
const FEEDS = [
  // Company / lab blogs
  { name: "OpenAI", url: "https://openai.com/news/rss.xml", kind: "lab", company: "OpenAI" },
  { name: "Google AI", url: "https://blog.google/technology/ai/rss/", kind: "lab", company: "Google" },
  { name: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", kind: "lab", company: "Google" },
  { name: "NVIDIA", url: "https://blogs.nvidia.com/feed/", kind: "lab", company: "NVIDIA" },
  { name: "AWS Machine Learning", url: "https://aws.amazon.com/blogs/machine-learning/feed/", kind: "lab", company: "Amazon" },
  { name: "Hugging Face Blog", url: "https://huggingface.co/blog/feed.xml", kind: "lab", company: "Hugging Face" },
  // News
  { name: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/", kind: "news" },
  { name: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", kind: "news" },
  { name: "MIT Technology Review", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", kind: "news" },
  { name: "Ars Technica AI", url: "https://arstechnica.com/ai/feed/", kind: "news" },
  { name: "MarkTechPost", url: "https://www.marktechpost.com/feed/", kind: "news" },
  // Research
  { name: "arXiv cs.AI", url: "https://rss.arxiv.org/rss/cs.AI", kind: "research", limit: 15 },
  { name: "arXiv cs.CL", url: "https://rss.arxiv.org/rss/cs.CL", kind: "research", limit: 10 },
  // Tools
  { name: "Product Hunt", url: "https://www.producthunt.com/feed", kind: "tools", aiOnly: true },
];

const AI_RE = /\b(ai|a\.i\.|artificial intelligence|llm|llms|gpt|genai|generative|machine learning|neural|deep learning|transformer|diffusion|chatbot|copilot|agent|agents|agentic|claude|gemini|llama|mistral|openai|anthropic|deepmind|hugging ?face|rag|embedding|inference|fine-?tun\w*|multimodal|reasoning model|foundation model|gpu|nvidia|deepseek|qwen|grok)\b/i;

const COMPANIES = [
  ["OpenAI", /\b(openai|chatgpt|gpt-?\d|sora|codex)\b/i],
  ["Anthropic", /\b(anthropic|claude)\b/i],
  ["Google", /\b(google|gemini|deepmind|gemma|bard|vertex)\b/i],
  ["Meta", /\b(meta|llama|facebook|instagram|whatsapp)\b/i],
  ["Microsoft", /\b(microsoft|copilot|azure|phi-?\d|bing)\b/i],
  ["NVIDIA", /\b(nvidia|cuda|blackwell|nemotron|rubin)\b/i],
  ["Apple", /\b(apple|siri|iphone)\b/i],
  ["Amazon", /\b(amazon|aws|bedrock|alexa|nova)\b/i],
  ["Mistral", /\bmistral\b/i],
  ["xAI", /\b(xai|grok)\b/i],
  ["DeepSeek", /\bdeepseek\b/i],
  ["Alibaba", /\b(alibaba|qwen)\b/i],
  ["Hugging Face", /\bhugging ?face\b/i],
];

const CATEGORY_RULES = [
  ["Business", /\b(raises?|raised|funding|series [a-f]|valuation|acqui\w+|ipo|revenue|investors?|layoffs?|partnership|deal|billion|startup)\b/i],
  ["Policy", /\b(regulat\w+|law|lawsuit|sued|court|congress|eu ai act|policy|ban|copyright|safety|governance|senate|government|privacy)\b/i],
  ["Models", /\b(model|models|weights|parameters|benchmarks?|open-?weights?|open-?source model|gpt-?\d[\w.]*|o\d(-mini)?|gemini \d[\w.]*|claude (opus|sonnet|haiku|fable)[\w. ]*|llama ?\d[\w.]*|qwen ?\d[\w.]*|deepseek[- ]?(v|r)\d[\w.]*|mistral (large|medium|small)|grok ?\d[\w.]*|reasoning model|multimodal|frontier)\b/i],
  ["Tools", /\b(launch\w*|releases?|released|introduc\w+|tool|app|api|sdk|plugin|feature|platform|assistant|agent|copilot|available|beta|update|now lets)\b/i],
];

// ---------------------------------------------------------------- helpers
export async function get(url, { json = false, timeout = 12000, headers = {} } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": UA, Accept: json ? "application/json" : "application/rss+xml, application/xml, text/xml, */*", ...headers },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return json ? res.json() : res.text();
  } finally {
    clearTimeout(t);
  }
}

const decode = (s = "") =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#8217;|&#8216;/g, "'").replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#8211;|&#8212;/g, "-").replace(/&#8230;/g, "...").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&amp;/g, "&");

const stripHtml = (s = "") =>
  decode(decode(s)).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? m[1] : "";
}

function parseFeed(xml) {
  const items = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const b of blocks) {
    let link = stripHtml(tag(b, "link"));
    if (!link) {
      const alt = b.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)/i) || b.match(/<link[^>]*href=["']([^"']+)/i);
      link = alt ? alt[1] : "";
    }
    const date = stripHtml(tag(b, "pubDate") || tag(b, "published") || tag(b, "updated") || tag(b, "dc:date"));
    const img =
      (b.match(/<media:(?:content|thumbnail)[^>]*url=["']([^"']+)/i) || [])[1] ||
      (b.match(/<enclosure[^>]*url=["']([^"']+\.(?:jpe?g|png|webp)[^"']*)/i) || [])[1] ||
      (decode(b).match(/<img[^>]*src=["']([^"']+)/i) || [])[1] || "";
    items.push({
      title: stripHtml(tag(b, "title")),
      url: link.trim(),
      date: date ? new Date(date).toISOString() : null,
      summary: stripHtml(tag(b, "description") || tag(b, "summary") || tag(b, "content")).slice(0, 320),
      image: img,
    });
  }
  return items.filter((i) => i.title && i.url);
}

function classify(item, defaultCat) {
  const text = `${item.title} ${item.summary}`;
  const companies = COMPANIES.filter(([, re]) => re.test(text)).map(([n]) => n);
  if (item.company && !companies.includes(item.company)) companies.unshift(item.company);
  let category = defaultCat;
  if (!category) {
    const title = item.title;
    category = (CATEGORY_RULES.find(([, re]) => re.test(title)) || CATEGORY_RULES.find(([, re]) => re.test(text)) || ["News"])[0];
  }
  return { ...item, companies: companies.slice(0, 4), category };
}

function score(item) {
  const ageH = item.date ? (Date.now() - new Date(item.date)) / 36e5 : 72;
  const recency = Math.max(0, 1 - ageH / (24 * 10)); // fades over ~10 days
  const pop = Math.log10(1 + (item.metric || 0)) / 6; // points / stars / likes
  const srcW = { lab: 0.45, hn: 0.12, models: 0.3, github: 0.25, news: 0.15, tools: 0.1, research: 0.05 }[item.kind] || 0.1;
  return +(recency * 0.6 + Math.min(pop, 0.4) + srcW).toFixed(3);
}

// re-rank so one source can't flood the top: each extra item from the same source costs 0.12
function diversify(list) {
  const used = {};
  const adj = (i) => i.score - 0.12 * (used[i.source] || 0);
  const out = [];
  const pool = [...list];
  while (pool.length) {
    let best = 0;
    for (let k = 1; k < Math.min(pool.length, 60); k++) if (adj(pool[k]) > adj(pool[best])) best = k;
    const [it] = pool.splice(best, 1);
    used[it.source] = (used[it.source] || 0) + 1;
    out.push(it);
  }
  list.splice(0, list.length, ...out);
}

// ---------------------------------------------------------------- collectors
async function collectFeeds() {
  const results = await Promise.allSettled(
    FEEDS.map(async (f) => {
      const xml = await get(f.url);
      let items = parseFeed(xml);
      if (f.aiOnly) items = items.filter((i) => AI_RE.test(`${i.title} ${i.summary}`));
      return items.slice(0, f.limit || 25).map((i) =>
        classify({ ...i, source: f.name, kind: f.kind, company: f.company }, f.kind === "research" ? "Research" : f.kind === "tools" ? "Tools" : null)
      );
    })
  );
  const status = FEEDS.map((f, i) => ({ name: f.name, ok: results[i].status === "fulfilled", count: results[i].value?.length || 0, error: results[i].reason?.message }));
  return { items: results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])), status };
}

async function collectHackerNews() {
  const since = Math.floor(Date.now() / 1000) - 7 * 86400;
  const data = await get(`https://hn.algolia.com/api/v1/search?tags=story&numericFilters=created_at_i>${since},points>60&hitsPerPage=300`, { json: true });
  return data.hits
    .filter((h) => h.title && AI_RE.test(h.title))
    .slice(0, 40)
    .map((h) =>
      classify({
        title: h.title,
        url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
        discuss: `https://news.ycombinator.com/item?id=${h.objectID}`,
        date: h.created_at,
        summary: `${h.points} points · ${h.num_comments || 0} comments on Hacker News`,
        source: "Hacker News",
        kind: "hn",
        metric: h.points,
        metricLabel: "points",
      })
    );
}

async function collectHFModels() {
  const data = await get("https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=30", { json: true });
  return data.map((m) => {
    const [org, name] = m.id.includes("/") ? m.id.split("/") : ["", m.id];
    return classify(
      {
        title: m.id,
        name,
        org,
        url: `https://huggingface.co/${m.id}`,
        date: m.createdAt || m.lastModified || null,
        summary: [m.pipeline_tag, m.library_name].filter(Boolean).join(" · ") || "model",
        task: m.pipeline_tag || "model",
        source: "Hugging Face Trending",
        kind: "models",
        metric: m.likes || 0,
        metricLabel: "likes",
        downloads: m.downloads || 0,
        trending: m.trendingScore || 0,
      },
      "Models"
    );
  });
}

async function collectGitHub() {
  const d = new Date(Date.now() - 14 * 86400e3).toISOString().slice(0, 10);
  const q = encodeURIComponent(`llm OR agent OR ai OR mcp OR rag created:>${d} stars:>40`);
  const data = await get(`https://api.github.com/search/repositories?q=${q}&sort=stars&order=desc&per_page=24`, {
    json: true,
    headers: { Accept: "application/vnd.github+json", ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) },
  });
  return data.items.map((r) =>
    classify(
      {
        title: r.full_name,
        name: r.name,
        org: r.owner?.login,
        url: r.html_url,
        date: r.created_at,
        summary: r.description || "",
        language: r.language,
        source: "GitHub Trending",
        kind: "github",
        metric: r.stargazers_count,
        metricLabel: "stars",
      },
      "Tools"
    )
  );
}

// ---------------------------------------------------------------- aggregate + cache
// Kept in memory per server instance; Vercel's CDN also caches the response (see app/api/data/route.js).
let cache = null;
let inflight = null;

async function refresh() {
  if (inflight) return inflight;
  inflight = (async () => {
    const t0 = Date.now();
    const [feeds, hn, hf, gh] = await Promise.allSettled([collectFeeds(), collectHackerNews(), collectHFModels(), collectGitHub()]);
    const val = (r) => (r.status === "fulfilled" ? r.value : []);
    const feedVal = feeds.status === "fulfilled" ? feeds.value : { items: [], status: [] };
    const status = [
      ...feedVal.status,
      { name: "Hacker News", ok: hn.status === "fulfilled", count: val(hn).length, error: hn.reason?.message },
      { name: "Hugging Face Trending", ok: hf.status === "fulfilled", count: val(hf).length, error: hf.reason?.message },
      { name: "GitHub Trending", ok: gh.status === "fulfilled", count: val(gh).length, error: gh.reason?.message },
    ];

    // de-duplicate by url + normalized title
    const seen = new Set();
    const news = [...feedVal.items, ...val(hn)]
      .filter((i) => {
        const k1 = i.url.replace(/[?#].*$/, "").replace(/\/$/, "");
        const k2 = i.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 60);
        if (seen.has(k1) || seen.has(k2)) return false;
        seen.add(k1); seen.add(k2);
        return true;
      })
      .filter((i) => !i.date || Date.now() - new Date(i.date) < 30 * 86400e3)
      .filter((i) => !/nsfw|porn|hentai/i.test(i.title))
      .map((i) => ({ ...i, id: Buffer.from(i.url).toString("base64url").slice(-16), score: score(i) }))
      .sort((a, b) => b.score - a.score);
    diversify(news);

    // keep it meeting-safe: drop NSFW / jailbreak-style entries
    const BLOCK = /nsfw|uncensor|porn|hentai|abliterat|jailbreak|erotic|f*?u?ck|无审查/i;
    const clean = (i) => !BLOCK.test(`${i.title} ${i.summary}`);
    const models = val(hf).filter(clean).map((i) => ({ ...i, id: i.title }));
    const repos = val(gh).filter(clean).map((i) => ({ ...i, id: i.title }));

    // if everything failed (e.g. offline), keep the old snapshot
    if (!news.length && !models.length && cache) {
      cache.stale = true;
      return cache;
    }
    cache = { updatedAt: new Date().toISOString(), tookMs: Date.now() - t0, news, models, repos, status, stale: false };
    console.log(`Refreshed: ${news.length} news, ${models.length} models, ${repos.length} repos in ${cache.tookMs}ms`);
    return cache;
  })().finally(() => (inflight = null));
  return inflight;
}

export async function getData(force) {
  if (force || !cache || Date.now() - new Date(cache.updatedAt) > CACHE_TTL_MS) return refresh();
  return cache;
}

