// PHONE MENU (≤560px): ☰ next to Settings opens a panel with the pages (Home · Yantra · Tools · Basecamp · About),
// dark/light mode and music; on the owner's phone also Rahasya + Insights (with today's visitors).
// Theme and music reuse the existing header buttons (hidden on phones) so their behaviour stays in one place.
const btn = document.getElementById('menu-open'), panel = document.getElementById('mnav');
if (btn && panel) {
  const themeBtn = document.getElementById('theme-toggle'), soundBtn = document.getElementById('gym-sound');
  const label = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    const t = panel.querySelector('[data-mn-theme]'); if (t) t.textContent = dark ? 'Light mode' : 'Dark mode';
    const on = soundBtn?.getAttribute('aria-pressed') === 'true';
    const s = panel.querySelector('[data-mn-sound]'); if (s) s.textContent = on ? 'Music on' : 'Music off';
    const n = document.querySelector('.insbtn .ins-n') as HTMLElement | null, b = panel.querySelector('[data-mn-ins]');
    if (b) b.textContent = n && !n.hidden ? n.textContent : '';
  };
  const setOpen = (o: boolean) => {
    panel.hidden = !o; btn.setAttribute('aria-expanded', String(o));
    if (o) { label(); (panel.querySelector('a, button') as HTMLElement | null)?.focus({ preventScroll: true }); }
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); setOpen(panel.hidden); });
  panel.addEventListener('click', (e) => {
    const q = (e.target as HTMLElement).closest<HTMLElement>('[data-mn]');
    if (q?.dataset.mn === 'theme') themeBtn?.click();
    if (q?.dataset.mn === 'sound') soundBtn?.click();
    if (q) return void setTimeout(label, 60);
    if ((e.target as HTMLElement).closest('a')) setOpen(false);
  });
  document.addEventListener('click', (e) => { if (!panel.hidden && !panel.contains(e.target as Node) && e.target !== btn) setOpen(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); btn.focus(); } });
  addEventListener('resize', () => { if (innerWidth > 560 && !panel.hidden) setOpen(false); });
  // owner: a small dot on ☰ when there are visitors today
  const dot = btn.querySelector<HTMLElement>('.menu-dot');
  new MutationObserver(() => { const n = document.querySelector('.insbtn .ins-n') as HTMLElement | null; if (dot) dot.hidden = !n || n.hidden; })
    .observe(document.querySelector('.insbtn') || document.body, { subtree: true, attributes: true, childList: true });
}
