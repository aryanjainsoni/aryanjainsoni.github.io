// What changed on the site recently — from GitHub's free public API (no key), fetched at build time.
// Used by Yantra → Prompt Studio ("Give me ideas"). If GitHub is slow or rate-limited, the site builds without it.
export type Commit = { msg: string; date: string };
const REPO = 'aryanjainsoni/aryanjainsoni.github.io';

let cached: Promise<{ commits: Commit[]; total7: number } | null> | undefined;
export function getRecentCommits(days = 7) {
  cached ??= (async () => {
    try {
      const since = new Date(Date.now() - days * 86_400_000).toISOString();
      const res = await fetch(`https://api.github.com/repos/${REPO}/commits?since=${since}&per_page=100`, {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'ascent-site-build' },
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
      const list = (await res.json()) as { commit: { message: string; author: { date: string } } }[];
      const commits = list.map((c) => ({ msg: c.commit.message.split('\n')[0].trim(), date: c.commit.author.date.slice(0, 10) }))
        .filter((c) => !/^merge\b|^bump\b|handoff/i.test(c.msg));
      return { commits: commits.slice(0, 40), total7: list.length };
    } catch (err) {
      console.warn('[github] skipped:', (err as Error).message);
      return null;
    }
  })();
  return cached;
}
