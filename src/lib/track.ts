// Visitor analytics helpers (GoatCounter — free, no cookies, no personal data; counts only).
// track(): count that a tool was used (an "event"). count(): read a public total, e.g. for "used 42 times".
export const GC = 'https://aryanjain.goatcounter.com';

export function track(event: string, title = event) {
  const gc = (window as unknown as { goatcounter?: { count?: (o: object) => void } }).goatcounter;
  try { gc?.count?.({ path: event, title, event: true }); } catch { /* blocked by an ad-blocker: fine */ }
}

/** public counter (needs "Allow adding visitor counts" ON in GoatCounter). path '' = whole site. */
export async function count(path = 'TOTAL', start?: string, end?: string): Promise<{ views: number; visitors: number } | null> {
  try {
    const q = start ? `?start=${start}${end ? `&end=${end}` : ''}` : '';
    const r = await fetch(`${GC}/counter/${encodeURIComponent(path)}.json${q}`);
    if (!r.ok) return null;
    const j = await r.json();
    const n = (x: unknown) => Number(String(x ?? '0').replace(/[^\d]/g, '')) || 0;
    return { views: n(j.count), visitors: n(j.count_unique) };
  } catch { return null; }
}
