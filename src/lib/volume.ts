// ONE master volume for every sound on the site (Basecamp music, notebook page-flip, Rahasya cove).
// Saved in this browser as "pref:volume" (0–100, default 60), so it is exactly the same on the next visit.
// It is the SITE's own level: the laptop's volume keys still change overall loudness (a website can't read or
// block them), but they never change this number.
// Pages that can't import (inline scripts) read localStorage "pref:volume" and listen for the 'ascent:volume' event.
export const VOL_KEY = 'pref:volume', VOL_LAST = 'pref:volume:last', VOL_DEFAULT = 60;

export function getVolume(): number {
  const raw = localStorage.getItem(VOL_KEY);
  const n = raw === null ? VOL_DEFAULT : Number(raw);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : VOL_DEFAULT;
}
/** % → gain, with an audio taper so 30% sounds like 30% (not barely different from 60%). */
export const volumeGain = (v = getVolume()) => Math.pow(v / 100, 1.7);

export function setVolume(v: number) {
  v = Math.max(0, Math.min(100, Math.round(v)));
  localStorage.setItem(VOL_KEY, String(v));
  if (v > 0) localStorage.setItem(VOL_LAST, String(v));
  dispatchEvent(new CustomEvent('ascent:volume', { detail: v }));
}
/** relative to the default level — at 60% every sound plays exactly as loud as it always did. */
export const volumeFactor = (v = getVolume()) => volumeGain(v) / volumeGain(VOL_DEFAULT);
export const lastAudible = () => Math.max(5, Number(localStorage.getItem(VOL_LAST)) || VOL_DEFAULT);

/** Keep a GainNode at the master level, with a short glide (no clicks) whenever it changes. */
export function bindGain(ctx: BaseAudioContext, node: GainNode, scale = 1) {
  node.gain.value = volumeFactor() * scale;
  const glide = () => { const t = ctx.currentTime; node.gain.cancelScheduledValues(t); node.gain.setTargetAtTime(volumeFactor() * scale, t, 0.06); };
  addEventListener('ascent:volume', glide);
  return () => removeEventListener('ascent:volume', glide);
}

// another tab of the site changed it → tell this tab
if (typeof window !== 'undefined') addEventListener('storage', (e) => { if (e.key === VOL_KEY) dispatchEvent(new CustomEvent('ascent:volume', { detail: getVolume() })); });
