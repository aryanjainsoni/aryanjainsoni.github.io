// LIVE VISITS (Supabase, supabase/live.sql): every page open is sent, so Insights shows every visit in real time —
// not "1 per phone per day" like GoatCounter. A visit = opening the site after 30+ min away; people = random browser id.
// No names, no IP, no cookies. Aryan's own devices (skipgc = t, set in Base.astro's head) never send anything.
import { rpc, helpReady } from '../lib/help';

(function () {
  if (!import.meta.env.PROD || !helpReady()) return;
  try { if (localStorage.getItem('skipgc') === 't') return; } catch { return; }
  const rnd = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map((b) => b.toString(16).padStart(2, '0')).join(''); };
  let vid = localStorage.getItem('ascent:vid'); if (!vid) { vid = rnd(); localStorage.setItem('ascent:vid', vid); }
  const last = Number(localStorage.getItem('ascent:last') || 0), now = Date.now();
  let sid = localStorage.getItem('ascent:sid'); const isNew = !sid || now - last > 30 * 60 * 1000;
  if (isNew) { sid = rnd(); localStorage.setItem('ascent:sid', sid); }
  localStorage.setItem('ascent:last', String(now));
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Other';
  const kind = innerWidth < 600 ? 'phone' : innerWidth < 1024 ? 'tablet' : 'laptop';
  let ref = ''; try { const r = document.referrer && new URL(document.referrer); if (r && r.host !== location.host) ref = r.host.replace(/^www\./, ''); } catch { /* ignore */ }
  if (!ref) { const u = new URLSearchParams(location.search).get('utm_source') || new URLSearchParams(location.search).get('ref'); if (u) ref = u; }
  rpc('track_hit', { p_vid: vid, p_sid: sid, p_new: isNew, p_path: location.pathname, p_device: `${os} ${kind}`, p_ref: ref }).catch(() => { /* offline / blocked: fine */ });
})();
