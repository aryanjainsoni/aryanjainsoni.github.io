// ☰ MENU next to Settings. Desktop: Home + About. Phone (≤560px): every page (Home · Yantra · Tools · Basecamp · About);
// music and dark/light live only in Settings; on the owner's phone also Rahasya + Insights (with today's visitors).
const btn = document.getElementById('menu-open'), panel = document.getElementById('mnav');
if (btn && panel) {
  const label = () => {
    const n = document.querySelector('.insbtn .ins-n') as HTMLElement | null, b = panel.querySelector('[data-mn-ins]');
    if (b) b.textContent = n && !n.hidden ? n.textContent : '';
  };
  const setOpen = (o: boolean) => {
    panel.hidden = !o; btn.setAttribute('aria-expanded', String(o));
    if (o) { label(); (panel.querySelector('a, button') as HTMLElement | null)?.focus({ preventScroll: true }); }
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); setOpen(panel.hidden); });
  panel.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setOpen(false);
  });
  document.addEventListener('click', (e) => { if (!panel.hidden && !panel.contains(e.target as Node) && e.target !== btn) setOpen(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); btn.focus(); } });
  // owner: a small dot on ☰ when there are visitors today
  const dot = btn.querySelector<HTMLElement>('.menu-dot');
  new MutationObserver(() => { const n = document.querySelector('.insbtn .ins-n') as HTMLElement | null; if (dot) dot.hidden = !n || n.hidden; })
    .observe(document.querySelector('.insbtn') || document.body, { subtree: true, attributes: true, childList: true });
}

// YANTRA icon: while hovered, the popped-out disc tilts toward the mouse (±16°)
const yb = document.querySelector<HTMLElement>('.yantrabtn');
if (yb && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let raf = 0;
  yb.addEventListener('pointermove', (e) => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const r = yb.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2 + 60;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 90)), dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 90));
      yb.style.setProperty('--ry', `${(dx * 16).toFixed(1)}deg`); yb.style.setProperty('--rx', `${(-dy * 16).toFixed(1)}deg`);
    });
  });
  yb.addEventListener('pointerleave', () => { yb.style.setProperty('--rx', '0deg'); yb.style.setProperty('--ry', '0deg'); });
}
