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
  // owner: a small dot on ☰ when there are visitors today (red .help = new messages / unread replies, set by help.ts / owner-ins.ts)
  const dot = btn.querySelector<HTMLElement>('.menu-dot');
  new MutationObserver(() => { const n = document.querySelector('.insbtn .ins-n') as HTMLElement | null; if (dot) dot.hidden = (!n || n.hidden) && !dot.classList.contains('help'); })
    .observe(document.querySelector('.insbtn') || document.body, { subtree: true, attributes: true, childList: true });
}

// YANTRA 3D disc (header). Hover opens it; the open disc tilts toward the mouse (--rx/--ry, ±14°).
// Hold the mouse (or move while pressed) and drag → spin it freely, 360° any way (--ax/--ay); let go → it keeps turning
// and slows down (momentum). A real drag cancels the click; a plain click opens Yantra. Leaving → eases back to the front.
// The same controller drives the Rahasya 3D book (.bucketbtn → .bk) the Panchāng plaque (.calbtn → .pc) and the Khazānā chest (.nav-hot → .ct), the Sādhana kund (.nav-sad → .kn).
function spin3d(yb: HTMLElement | null, inner: string) {
  if (!yb || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const disc = yb.querySelector<HTMLElement>(inner)!;
  const set = (k: string, v: number) => yb.style.setProperty(k, `${v.toFixed(1)}deg`);
  let ax = 0, ay = 0, vx = 0, vy = 0, lx = 0, ly = 0, lt = 0, down = false, dragging = false, moved = false, hold = 0, coast = 0, raf = 0;
  const tilt = (e: PointerEvent) => {
    const r = disc.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 90)), dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 90));
    set('--ry', dx * 14); set('--rx', -dy * 14);
  };
  const startDrag = () => { if (dragging) return; dragging = true; cancelAnimationFrame(coast); yb.classList.add('open', 'dragging'); yb.classList.remove('coasting'); set('--rx', 0); set('--ry', 0); };
  disc.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); down = true; moved = false; lx = e.clientX; ly = e.clientY; lt = performance.now(); vx = vy = 0;
    disc.setPointerCapture(e.pointerId);
    hold = window.setTimeout(startDrag, 180); // long-press → grab
  });
  disc.addEventListener('pointermove', (e) => {
    if (!down) { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => tilt(e)); return; }
    const dx = e.clientX - lx, dy = e.clientY - ly;
    if (!dragging && Math.hypot(dx, dy) > 5) startDrag(); // or just start moving
    if (!dragging) return;
    moved = true;
    const now = performance.now(), dt = Math.max(8, now - lt);
    ay += dx * 0.6; ax -= dy * 0.6; vy = (dx * 0.6) / dt * 16; vx = (-dy * 0.6) / dt * 16;
    set('--ay', ay); set('--ax', ax); lx = e.clientX; ly = e.clientY; lt = now;
  });
  const release = (e: PointerEvent) => {
    if (!down) return; down = false; clearTimeout(hold);
    try { disc.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    if (!dragging) return;
    dragging = false; yb.classList.remove('dragging'); yb.classList.add('coasting');
    const step = () => { // momentum: keep turning, slow down
      vx *= 0.95; vy *= 0.95; ax += vx; ay += vy; set('--ax', ax); set('--ay', ay);
      if (Math.abs(vx) + Math.abs(vy) > 0.15) coast = requestAnimationFrame(step);
      else { yb.classList.remove('coasting'); if (!yb.matches(':hover')) close(); }
    };
    coast = requestAnimationFrame(step);
  };
  disc.addEventListener('pointerup', release);
  disc.addEventListener('pointercancel', release);
  yb.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopImmediatePropagation(); moved = false; } }, true); // a drag is not a click
  const close = () => { // back to the front, the short way round
    ax = ((ax % 360) + 540) % 360 - 180; ay = ((ay % 360) + 540) % 360 - 180;
    yb.classList.add('coasting'); set('--ax', ax); set('--ay', ay);
    requestAnimationFrame(() => { yb.classList.remove('coasting', 'open'); ax = ay = 0; set('--ax', 0); set('--ay', 0); set('--rx', 0); set('--ry', 0); });
  };
  yb.addEventListener('pointerleave', () => { if (!down && !yb.classList.contains('coasting')) close(); });
}
spin3d(document.querySelector<HTMLElement>('.yantrabtn'), '.yt');
spin3d(document.querySelector<HTMLElement>('.bucketbtn'), '.bk');
spin3d(document.querySelector<HTMLElement>('.calbtn'), '.pc');
spin3d(document.querySelector<HTMLElement>('.nav-hot'), '.ct');
spin3d(document.querySelector<HTMLElement>('.nav-sad'), '.kn');
