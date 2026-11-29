// OWNER-ONLY INSIGHTS ICON (header). Shows only on devices where the passcode vault has opened once
// (see isOwner). Badge = visitors today, from GoatCounter's public counter,
// cached 5 min so page changes don't re-ask. Visitors never see the icon; /insights/ itself stays locked.
import { count } from '../lib/track';

// Owner device = this browser already holds Aryan's passcode vault (fit:vault, or fit:plain if the lock is off).
// Visitors can't create one (owner.json makes new devices ask for the passcode), so no unlock is needed to show the icon.
export const isOwner = () => {
  try { return localStorage.getItem('ascent:owner') === '1' || localStorage.getItem('fit:vault') != null || localStorage.getItem('fit:plain') != null; } catch { return false; }
};

async function show() {
  const btn = document.querySelector<HTMLElement>('[data-owner-only]');
  if (!btn || !isOwner()) return;
  btn.hidden = false; document.documentElement.classList.add('is-owner');
  const badge = btn.querySelector<HTMLElement>('.ins-n'); if (!badge) return;
  const today = new Date().toISOString().slice(0, 10);
  let n: number | null = null;
  try { const c = JSON.parse(sessionStorage.getItem('ins:today') || 'null'); if (c && c.d === today && Date.now() - c.t < 300000) n = c.n; } catch { /* ignore */ }
  if (n === null) {
    const r = await count('TOTAL', today, today);
    if (!r) return;
    n = r.visitors;
    try { sessionStorage.setItem('ins:today', JSON.stringify({ d: today, t: Date.now(), n })); } catch { /* ignore */ }
  }
  if (n > 0) { badge.textContent = n > 99 ? '99+' : String(n); badge.hidden = false; btn.setAttribute('aria-label', `Insights — ${n} visitor${n === 1 ? '' : 's'} today (private)`); }
}
show();
addEventListener('ascent:owner', show);
