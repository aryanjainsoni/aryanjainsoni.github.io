// LIVE GITHUB card (Consistency.astro). The page is built with the numbers of the last deploy; the browser then asks GitHub's public
// API (no key, nothing about the visitor is sent) for the newest commits and repos: on load and every 2 min while the tab is visible.
// Updates [data-gh] numbers, the last days of the .gh heatmap and the latest-commits list. Answers are kept 2 min in sessionStorage
// (GitHub allows ~10 searches a minute per visitor); on any error the built numbers simply stay.
const card = document.querySelector<HTMLElement>('.gh[data-user]');
const level = (n: number) => (n >= 20 ? 4 : n >= 10 ? 3 : n >= 4 ? 2 : n > 0 ? 1 : 0);
const ago = (iso: string) => { const m = Math.max(0, Math.round((Date.now() - +new Date(iso)) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
type C = { msg: string; repo: string; url: string; at: string };
const put = (k: string, v: string | number) => card?.querySelectorAll(`[data-gh="${k}"]`).forEach((e) => { e.textContent = String(v); });
const num = (k: string) => Number(card?.querySelector(`[data-gh="${k}"]`)?.textContent?.replace(/\D/g, '') || 0);

async function load(): Promise<{ commits: number; repos: number; list: C[]; t: number } | null> {
  const u = card!.dataset.user, KEY = 'gh-live';
  try { const s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (s && Date.now() - s.t < 115_000) return s; } catch { /* ignore */ }
  const j = async (p: string) => { const r = await fetch('https://api.github.com' + p); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
  try {
    const [c, p] = await Promise.all([j(`/search/commits?q=author:${u}&sort=author-date&order=desc&per_page=100`), j(`/users/${u}`)]);
    const d = { commits: c.total_count, repos: p.public_repos, t: Date.now(), list: c.items.map((x: any) => ({ msg: x.commit.message.split('\n')[0], repo: x.repository.name, url: x.html_url, at: x.commit.author.date })) };
    try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch { /* private mode */ }
    return d;
  } catch { return null; }
}
async function run() {
  const d = await load(); if (!d || !card) return;
  if (d.commits >= num('commits')) put('commits', d.commits);
  put('repos', d.repos);
  const cells = [...card.querySelectorAll<HTMLElement>('.cell[data-k]')].filter((c) => c.style.visibility !== 'hidden'), days = new Map<string, number>();
  for (const c of d.list) { const k = c.at.slice(0, 10); days.set(k, (days.get(k) || 0) + 1); }
  let add = 0;
  for (const c of cells.slice(-3)) { // only the days since the last deploy can have changed
    const was = parseInt(c.dataset.t || '') || 0, n = days.get(c.dataset.k!) || 0; if (n <= was) continue;
    add += n - was; const l = level(n); c.className = c.className.replace(/\bl\d\b/, `l${l}`); c.dataset.l = String(l); c.dataset.t = `${n} contribution${n > 1 ? 's' : ''}`;
  }
  if (add) put('total', num('total') + add);
  let i = cells.length - 1, s = 0; if (cells[i]?.dataset.l === '0') i--; while (i >= 0 && cells[i].dataset.l !== '0') { s++; i--; } put('streak', s); if (s > num('best')) put('best', s);
  if (d.list[0]) put('when', `live · last commit ${ago(d.list[0].at)}`);
  card.querySelectorAll<HTMLAnchorElement>('[data-gh-c]').forEach((a, n) => { const c = d.list[n]; if (!c || !c.url.startsWith('https://github.com/')) return; a.href = c.url; a.querySelector('b')!.textContent = c.msg; a.querySelector('small')!.textContent = `${c.repo} · ${ago(c.at)}`; });
}
if (card) { run(); setInterval(() => { if (!document.hidden) run(); }, 120_000); document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); }); }
