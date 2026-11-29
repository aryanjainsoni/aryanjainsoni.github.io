// Site volume UI: the popover on the header sound button + the slider in Settings → Sound.
// Desktop: hover the sound button. Phone: long-press it (a normal tap still mutes / unmutes). Keyboard: ↑/↓ on the button.
import { getVolume, setVolume, lastAudible } from '../lib/volume';

const snd = document.getElementById('gym-sound');
const wrap = snd?.closest<HTMLElement>('.snd-wrap');
const pop = document.getElementById('vol-pop');
const soundOn = () => localStorage.getItem('gym:sound') === 'on';
const setSound = (on: boolean) => {
  if (soundOn() === on) return;
  localStorage.setItem('gym:sound', on ? 'on' : 'off');
  dispatchEvent(new CustomEvent('ascent:music', { detail: on }));
  dispatchEvent(new Event('ascent:music-state'));
};

function render() {
  const v = getVolume(), on = soundOn();
  document.querySelectorAll<HTMLInputElement>('[data-vol-range]').forEach((r) => {
    if (document.activeElement !== r || r.value !== String(v)) r.value = String(v);
    r.style.setProperty('--fill', v + '%'); r.setAttribute('aria-valuetext', `${v} percent`);
  });
  document.querySelectorAll('[data-vol-val]').forEach((e) => (e.textContent = v + '%'));
  if (snd) {
    snd.style.setProperty('--vol', String(on ? v / 100 : 0));
    snd.dataset.level = String(!on || v === 0 ? 0 : v < 34 ? 1 : v < 67 ? 2 : 3);
    snd.title = on ? `Site sound · ${v}% — tap to mute` : 'Site sound off — tap to turn on';
  }
}

// one change path for every slider: 0% = muted, moving up from 0 turns sound back on
function onRange(r: HTMLInputElement) {
  const v = Number(r.value);
  setVolume(v);
  if (v === 0) setSound(false); else setSound(true);
}
document.querySelectorAll<HTMLInputElement>('[data-vol-range]').forEach((r) => {
  r.addEventListener('input', () => onRange(r));
  r.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault(); r.value = String(Math.max(0, Math.min(100, Number(r.value) + (e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 5 : -5)))); onRange(r);
    }
    if (e.key === 'Escape' && pop?.contains(r)) { e.stopPropagation(); close(); snd?.focus(); }
  });
});
// turning sound on while the level is 0 → come back at the last level you used
const wake = () => { if (soundOn() && getVolume() === 0) setVolume(lastAudible()); render(); };
addEventListener('ascent:music', wake); addEventListener('ascent:music-state', wake);
addEventListener('ascent:volume', render);
addEventListener('storage', (e) => { if (e.key === 'gym:sound' || e.key === 'pref:volume') render(); });

// ---- popover ----
let openT = 0, closeT = 0, suppressClick = false, pressT = 0;
function open(focus = false) {
  if (!pop) return; clearTimeout(closeT);
  pop.hidden = false; requestAnimationFrame(() => pop.classList.add('open'));
  snd?.setAttribute('aria-expanded', 'true');
  if (focus) pop.querySelector<HTMLInputElement>('[data-vol-range]')?.focus();
}
function close() {
  if (!pop || pop.hidden) return;
  pop.classList.remove('open'); snd?.setAttribute('aria-expanded', 'false');
  setTimeout(() => { if (!pop.classList.contains('open')) pop.hidden = true; }, 220);
}
const canHover = matchMedia('(hover: hover) and (pointer: fine)');
if (snd && wrap && pop) {
  wrap.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse' || !canHover.matches) return; clearTimeout(closeT); openT = window.setTimeout(() => open(), 180); });
  wrap.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return; clearTimeout(openT);
    closeT = window.setTimeout(() => { if (!pop.contains(document.activeElement)) close(); }, 380);
  });
  // phone: long-press opens it (and that press doesn't also mute)
  snd.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    pressT = window.setTimeout(() => { pressT = 0; suppressClick = true; navigator.vibrate?.(10); open(); }, 430);
  });
  const cancelPress = () => { clearTimeout(pressT); pressT = 0; };
  snd.addEventListener('pointerup', cancelPress); snd.addEventListener('pointercancel', cancelPress); snd.addEventListener('pointerleave', cancelPress);
  snd.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('click', (e) => { if (suppressClick && snd.contains(e.target as Node)) { suppressClick = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  // keyboard
  snd.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); open(true); } });
  pop.addEventListener('focusout', () => setTimeout(() => { if (!wrap.contains(document.activeElement) && !wrap.matches(':hover')) close(); }, 0));
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !wrap.contains(e.target as Node)) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) close(); });
}
render();
