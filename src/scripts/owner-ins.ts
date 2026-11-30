// OWNER-ONLY INSIGHTS ICON (header). Shows only on devices where the passcode vault has opened once
// (see isOwner). Badge = visitors today, from GoatCounter's public counter,
// cached 2 min so page changes don't re-ask. Visitors never see the icon; /insights/ itself stays locked.
import { count } from '../lib/track';
import { ownerUnread, ownerKey, helpReady, rpc } from '../lib/help';
const liveToday = async () => { const k = ownerKey(); if (!k || !helpReady()) return null; try { return await rpc<number>('live_today', { p_key: k }); } catch { return null; } };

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
  try { const c = JSON.parse(sessionStorage.getItem('ins:today') || 'null'); if (c && c.d === today && Date.now() - c.t < 120000) n = c.n; } catch { /* ignore */ }
  if (n === null) {
    const live = await liveToday(); // every visit (Supabase) when set up — else GoatCounter's 1-per-phone count
    if (live != null) n = live;
    else { const r = await count('TOTAL', today, today); if (!r) return; n = r.visitors; }
    try { sessionStorage.setItem('ins:today', JSON.stringify({ d: today, t: Date.now(), n })); } catch { /* ignore */ }
  }
  const cv = btn.querySelector<HTMLElement>('[data-ic-v]'); if (cv) cv.textContent = String(n);
  if (n > 0) { badge.textContent = n > 99 ? '99+' : String(n); badge.hidden = false; btn.setAttribute('aria-label', `Insights — ${n} visit${n === 1 ? '' : 's'} today (private)`); }
}
// new Help messages (needs the inbox key on this device — set once in Insights → Inbox)
export async function showMsgs() {
  const btn = document.querySelector<HTMLElement>('[data-owner-only]');
  if (!btn || !isOwner()) return;
  const n = await ownerUnread();
  const m = btn.querySelector<HTMLElement>('.ins-m'), mn = document.querySelector<HTMLElement>('[data-mn-msg]'), dot = document.querySelector<HTMLElement>('#menu-open .menu-dot');
  const has = !!n && n > 0, txt = n && n > 99 ? '99+' : String(n ?? '');
  if (m) { m.textContent = txt; m.hidden = !has; }
  if (mn) { mn.textContent = '✉ ' + txt; mn.hidden = !has; }
  const cm = btn.querySelector<HTMLElement>('[data-ic-m]'), go = btn.querySelector<HTMLElement>('[data-ic-go]');
  if (cm) cm.textContent = n == null ? '—' : String(n);
  if (go) go.textContent = has ? 'Open inbox →' : 'Open Insights →';
  (btn as HTMLAnchorElement).href = has ? '/insights/#inbox' : '/insights/';
  if (has) { btn.setAttribute('aria-label', `Insights — ${n} new message${n === 1 ? '' : 's'} (private)`); if (dot) { dot.hidden = false; dot.classList.add('help'); } }
}
show();
showMsgs();
addEventListener('ascent:owner', () => { show(); showMsgs(); });
addEventListener('ascent:help-seen', showMsgs);
