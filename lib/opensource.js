// Curated open-source projects (lib/opensource.json) with live GitHub stats.
// Set GITHUB_TOKEN on the host: without it GitHub allows only 60 calls an hour.
import list from "./opensource.json";
import { get } from "./news.js";

const TTL_MS = 12 * 3600e3;
let oss = null, inflight = null;

async function refresh() {
  const old = Object.fromEntries((oss?.items || []).map((i) => [i.repo.toLowerCase(), i]));
  const headers = { Accept: "application/vnd.github+json", ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) };
  const items = [];
  for (let i = 0; i < list.length; i += 6) {
    const batch = await Promise.all(
      list.slice(i, i + 6).map(async (p) => {
        try {
          const r = await get(`https://api.github.com/repos/${p.repo}`, { json: true, headers });
          return { ...p, repo: r.full_name, stars: r.stargazers_count, pushed: r.pushed_at, about: r.description, language: r.language, license: r.license?.spdx_id, avatar: r.owner?.avatar_url, url: r.html_url };
        } catch {
          return { ...(old[p.repo.toLowerCase()] || {}), ...p, url: `https://github.com/${p.repo}` };
        }
      })
    );
    items.push(...batch);
  }
  oss = { updatedAt: new Date().toISOString(), items };
  return oss;
}

export async function getOpenSource() {
  const ttl = oss?.items.some((i) => !i.stars) ? 3600e3 : TTL_MS; // retry hourly if GitHub rate-limited some
  if (oss && Date.now() - new Date(oss.updatedAt) < ttl) return oss;
  return (inflight ||= refresh().finally(() => (inflight = null)));
}
