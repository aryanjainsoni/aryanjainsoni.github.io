// INSIGHTS → 🟢 LIVE card (owner, inside the unlocked page). Real-time visits from supabase/live.sql:
// visits / page views / people for today · 7 days · 30 days, who's online now, and the latest page opens ("12 sec ago").
// Refreshes every 15 s; the "ago" times tick every second. Needs the same inbox key as Insights → Inbox.
import { rpc, helpReady, ownerKey, esc } from '../lib/help';

type Tot = { visits: number; views: number; people: number };
type Stats = { today: Tot; week: Tot; month: Tot; online: number; recent: { at: string; path: string; device?: string; ref?: string; new: boolean; who: string }[] };

const since = (iso: string) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return s < 60 ? `${s} sec ago` : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
const fmt = (n: number) => n.toLocaleString('en-IN');

export function initLive(el: HTMLElement) {
  let timer = 0;
  async function load() {
    const k = ownerKey();
    if (!helpReady() || !k) { el.hidden = true; return; }
    let s: Stats;
    try { s = await rpc<Stats>('live_stats', { p_key: k }); } catch { el.hidden = true; return; }
    el.hidden = false;
    const tot = (t: Tot, l: string) => `<div class="lv-col"><p class="ylabel">${l}</p><div class="lv-n"><b>${fmt(t.visits)}</b><span>visits</span></div><div class="lv-s"><span>📄 ${fmt(t.views)} page views</span><span>👤 ${fmt(t.people)} people</span></div></div>`;
    const last = s.recent[0];
    el.innerHTML = `<div class="lv-head"><h2><span class="lv-dot${s.online ? ' on' : ''}"></span>Live</h2>
        <span class="lv-on">${s.online ? `<b>${s.online}</b> on the site now` : 'Nobody on the site right now'}</span></div>
      ${last ? `<p class="lv-last">Last visit <b data-ago="${last.at}">${since(last.at)}</b> · ${esc(last.path)} · ${esc(last.device || '')}${last.ref ? ` · from ${esc(last.ref)}` : ''}</p>` : '<p class="lv-last">No visits yet — share your link!</p>'}
      <div class="lv-grid">${tot(s.today, 'Today')}${tot(s.week, '7 days')}${tot(s.month, '30 days')}</div>
      ${s.recent.length ? `<details class="lv-feed"><summary>Latest page opens</summary><ul>${s.recent.map((r) => `<li><time data-ago="${r.at}">${since(r.at)}</time><span>${r.new ? '<i>new visit</i> ' : ''}${esc(r.path)}</span><small>${esc(r.device || '')}${r.ref ? ` · ${esc(r.ref)}` : ''} · #${esc(r.who)}</small></li>`).join('')}</ul></details>` : ''}
      <p class="fine">Every visit counts here (a new visit starts after 30 min away). Your own devices are never counted.</p>`;
  }
  load();
  clearInterval(timer);
  timer = window.setInterval(() => {
    el.querySelectorAll<HTMLElement>('[data-ago]').forEach((t) => (t.textContent = since(t.dataset.ago!)));
  }, 1000);
  window.setInterval(() => { if (!document.hidden) { const open = el.querySelector('details')?.open; load().then(() => { const d = el.querySelector('details'); if (d && open) d.open = true; }); } }, 15000);
  addEventListener('ascent:help-seen', load);
}
