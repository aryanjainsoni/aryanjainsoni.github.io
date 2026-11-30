// Visitor analytics helpers (GoatCounter — free, no cookies, no personal data; counts only).
// track(): count that a tool was used (an "event"). count(): read a public total, e.g. for "used 42 times".
export const GC = 'https://aryanjain.goatcounter.com';

export function track(event: string, title = event) {
  const gc = (window as unknown as { goatcounter?: { count?: (o: object) => void } }).goatcounter;
  try { gc?.count?.({ path: event, title, event: true }); } catch { /* blocked by an ad-blocker: fine */ }
}

// GoatCounter allows ~4 requests/second → every request waits its turn (one every 280 ms) and retries on 429.
let next = 0;
export async function gcFetch(url: string, init?: RequestInit, tries = 3): Promise<Response> {
  const wait = Math.max(0, next - Date.now()); next = Math.max(next, Date.now()) + 280;
  if (wait) await new Promise((r) => setTimeout(r, wait));
  const r = await fetch(url, init);
  if (r.status === 429 && tries > 0) {
    const s = Number(r.headers.get('X-Rate-Limit-Reset')) || 1;
    await new Promise((res) => setTimeout(res, s * 1000 + 100));
    return gcFetch(url, init, tries - 1);
  }
  return r;
}

/** public counter (needs "Allow adding visitor counts" ON in GoatCounter). 404 = no visits yet → zeros. */
// Counting starts on SINCE (29 Nov 2026, the first day friends visited; his own devices are skipped from 30 Nov).
// (no start date = GoatCounter returns 0, so a start is always sent)
export const SINCE = '2026-11-29';
export async function count(path = 'TOTAL', start = SINCE, end?: string): Promise<{ views: number; visitors: number } | null> {
  try {
    // GoatCounter's end date is exclusive → ask up to the next day so `end` itself is counted
    const nx = (d: string) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
    if (start < SINCE) start = SINCE;
    if (end && end < SINCE) return { views: 0, visitors: 0 };
    // GoatCounter quirk (checked 30 Nov 2026): a range that ends today, or has no end, returns 0 for today's visits —
    // today only shows up once the end is 2 days ahead. So: past ranges → end+1, anything reaching today → today+2.
    const today = new Date().toISOString().slice(0, 10);
    const e = !end || end >= today ? nx(nx(today)) : nx(end);
    const q = `?start=${start}&end=${e}`;
    const r = await gcFetch(`${GC}/counter/${encodeURIComponent(path)}.json${q}`);
    if (r.status === 404) return { views: 0, visitors: 0 };
    if (!r.ok) return null;
    const j = await r.json();
    const n = (x: unknown) => Number(String(x ?? '0').replace(/[^\d]/g, '')) || 0;
    return { views: n(j.count), visitors: n(j.count_unique) };
  } catch { return null; }
}
