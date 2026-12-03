// GitHub activity at build time (public data, no token). If GitHub does not answer, returns null and the site builds without the card.
// The page then keeps itself fresh in the browser: src/scripts/gh-live.ts.
import { site } from '../data/site';
export type GitHub = { total: number; commits: number; repos: number; byDay: Map<string, number>; latest: { msg: string; repo: string; url: string; at: string }[] };
export const ghLevel = (n: number) => (n >= 20 ? 4 : n >= 10 ? 3 : n >= 4 ? 2 : n > 0 ? 1 : 0); // same scale in gh-live.ts
// Three tries: one dropped connection must not remove the card from a deploy.
const get = async (u: string, tries = 3): Promise<Response> => {
  try {
    const r = await fetch(u, { headers: { 'User-Agent': 'static-site-build' }, signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(`GitHub HTTP ${r.status}`);
    return r;
  } catch (err) {
    if (tries <= 1) throw err;
    await new Promise((f) => setTimeout(f, 1500));
    return get(u, tries - 1);
  }
};
let cached: Promise<GitHub | null> | undefined;
export function getGitHub() {
  cached ??= (async () => {
    try {
      const html = await (await get(`https://github.com/users/${site.github}/contributions`)).text();
      const date = new Map([...html.matchAll(/data-date="([\d-]+)"[^>]*?id="([^"]+)"/g)].map((m) => [m[2], m[1]]));
      const byDay = new Map<string, number>();
      for (const m of html.matchAll(/<tool-tip[^>]*?for="([^"]+)"[^>]*>\s*(\d+) contribution/g)) { const d = date.get(m[1]); if (d) byDay.set(d, Number(m[2])); }
      if (!date.size) throw new Error('calendar not found');
      const total = [...byDay.values()].reduce((a, b) => a + b, 0);
      const api = async (p: string) => (await get('https://api.github.com' + p)).json().catch(() => null);
      const [c, u] = await Promise.all([api(`/search/commits?q=author:${site.github}&sort=author-date&order=desc&per_page=3`).catch(() => null), api(`/users/${site.github}`).catch(() => null)]);
      return { total, byDay, commits: c?.total_count ?? total, repos: u?.public_repos ?? 0,
        latest: (c?.items ?? []).map((x: any) => ({ msg: x.commit.message.split('\n')[0], repo: x.repository.name, url: x.html_url, at: x.commit.author.date })) };
    } catch (err) { console.warn('[github] skipped:', (err as Error).message); cached = undefined; return null; }
  })();
  return cached;
}
