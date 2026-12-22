// INSTALL + OFFLINE — registers /sw.js (public/sw.js) and drives Settings → App.
const $ = (s: string) => document.querySelector(s) as HTMLElement | null;
const toast = (m: string) => (window as any).ascentToast?.(m);
const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let deferred: any = null;

if ('serviceWorker' in navigator && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').then(() => ui()).catch(() => ui()));
  navigator.serviceWorker.addEventListener?.('controllerchange', () => ui());
}
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; ui(); });
addEventListener('appinstalled', () => { deferred = null; toast('Ascent installed ✓'); ui(); });
addEventListener('offline', () => toast('You’re offline — saved pages still work'));
addEventListener('online', () => toast('Back online ✓'));

function ui() {
  const btn = $('[data-install]'), note = $('[data-install-note]'), pill = $('[data-offline-pill]'), onote = $('[data-offline-note]');
  if (btn && note) {
    if (standalone()) { btn.hidden = true; note.textContent = 'Installed ✓ — you’re using the app.'; }
    else { btn.hidden = false; btn.textContent = deferred ? 'Install' : 'How?'; }
  }
  if (pill) {
    const ready = !!navigator.serviceWorker?.controller;
    const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    pill.textContent = local ? 'Live site only' : ready ? 'Ready ✓' : 'Setting up…';
    pill.classList.toggle('ok', ready);
    if (onote) onote.textContent = ready ? 'Pages you’ve opened work without internet.' : 'Turns on after this page loads once.';
  }
}
document.addEventListener('click', async (e) => {
  if (!(e.target as HTMLElement).closest('[data-install]')) return;
  if (deferred) { deferred.prompt(); const r = await deferred.userChoice.catch(() => null); deferred = null; if (r?.outcome !== 'accepted') toast('Install cancelled'); ui(); return; }
  alert(ios
    ? 'On iPhone / iPad (Safari):\n\n1. Tap the Share button (square with ↑)\n2. Tap “Add to Home Screen”\n3. Tap Add'
    : 'In Chrome / Edge:\n\nOpen the browser menu (⋮) → “Install Ascent” (or “Add to Home screen” on Android).\n\nIf it’s not there, the app may already be installed.');
});
addEventListener('ascent:prefs', ui);
ui();

// SMART INSTALL CARD — phones only, from the 2nd visit, 8 s after load, never in the installed app, and at most once
// every 14 days after "Not now". Android: the real install prompt. iPhone: the 3 Safari steps.
(function smartInstall() {
  try {
    if (standalone() || innerWidth > 760 || location.pathname.startsWith('/chitrashala')) return; // not over the museum's door buttons
    const last = Number(localStorage.getItem('ascent:lastvisit') || 0), now = Date.now();
    let n = Number(localStorage.getItem('ascent:visits') || 0);
    if (now - last > 30 * 60 * 1000) { n++; localStorage.setItem('ascent:visits', String(n)); }
    localStorage.setItem('ascent:lastvisit', String(now));
    const snooze = Number(localStorage.getItem('ascent:install-snooze') || 0);
    if (n < 2 || now < snooze) return;
    setTimeout(() => {
      if (standalone() || (!deferred && !ios)) return;
      const el = document.createElement('div'); el.className = 'inst-card'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Install Ascent');
      el.innerHTML = `<img src="/icons/icon-192.png?v=3" alt="" width="48" height="48" /><div><b>Install Ascent</b><span>${ios ? 'Tap <b>Share</b> ⬆︎ → <b>Add to Home Screen</b>' : 'Opens like an app · works offline · free tools in one tap'}</span></div>
        ${ios ? '' : '<button type="button" class="inst-go">Install</button>'}<button type="button" class="inst-x" aria-label="Not now">×</button>`;
      document.body.append(el); requestAnimationFrame(() => el.classList.add('in'));
      const close = (snoozeDays: number) => { localStorage.setItem('ascent:install-snooze', String(Date.now() + snoozeDays * 864e5)); el.classList.remove('in'); setTimeout(() => el.remove(), 300); };
      el.querySelector('.inst-x')!.addEventListener('click', () => close(14));
      el.querySelector('.inst-go')?.addEventListener('click', async () => { if (!deferred) return close(14); deferred.prompt(); const r = await deferred.userChoice.catch(() => null); deferred = null; close(r?.outcome === 'accepted' ? 3650 : 14); ui(); });
    }, 8000);
  } catch { /* storage blocked */ }
})();
