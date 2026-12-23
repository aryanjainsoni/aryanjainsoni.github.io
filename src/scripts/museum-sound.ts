// CHITRASHALA SOUND — modern ambient music + quiet museum hall + your own footsteps on the floor.
// Files: public/audio/museum/*.m4a (Pixabay, free under the Pixabay Content License; see AI_HANDOFF).
// Starts on the "Open the door" click (browsers only allow sound after a click), fades in, follows the
// site's master volume (src/lib/volume.ts) and the 🔊 button (saved as "pref:museum-sound").
import { bindGain } from '../lib/volume';

type Where = () => { x: number; z: number; mode: string };
const KEY = 'pref:museum-sound';
export const soundOn = () => localStorage.getItem(KEY) !== 'off';

export function museumSound(where: Where) {
  let ctx: AudioContext | null = null, master: GainNode, music: GainNode, hall: GainNode, steps: GainNode, stepSrc: AudioBufferSourceNode | null = null;
  let raf = 0, last = 0, px = 0, pz = 0, speed = 0, started = false, stepsMax = 0, ramp = 0;
  // levels (before the site's master volume): music 5%, hall a soft whisper, steps blended in at a natural level
  const MUSIC = 0.05, HALL = 0.14, STEPS = 0.28;

  const load = async (c: AudioContext, name: string) => c.decodeAudioData(await (await fetch(`/audio/museum/${name}.m4a`)).arrayBuffer());
  // skip silence at the start/end of a clip so the loop has no gap
  const edges = (b: AudioBuffer, th = 0.02) => { const d = b.getChannelData(0); let a = 0, z = d.length - 1; while (a < z && Math.abs(d[a]) < th) a++; while (z > a && Math.abs(d[z]) < th) z--; return [a / b.sampleRate, z / b.sampleRate]; };
  const loop = (b: AudioBuffer, to: AudioNode, trim = false) => { const s = ctx!.createBufferSource(); s.buffer = b; s.loop = true; if (trim) { const [a, z] = edges(b); s.loopStart = a; s.loopEnd = z; } s.connect(to); s.start(0, trim ? s.loopStart : 0); return s; };
  const glide = (g: GainNode, v: number, t = 0.25) => { const n = ctx!.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(v, n, t); };

  // PRIME: the files are fetched + decoded as soon as the museum loads (a suspended AudioContext is allowed
  // before any click), so the sound is ready the moment the door opens: no silent gap while 4 MB download.
  let ready: Promise<boolean> | null = null, bufs: AudioBuffer[] = [];
  function prime() {
    if (ready || !soundOn()) return ready;
    ctx = new AudioContext();
    if (ctx.state === 'running') ctx.suspend();
    ready = Promise.all([load(ctx, 'music'), load(ctx, 'hall'), load(ctx, 'steps')]).then((b) => { bufs = b; return true; }, () => false);
    return ready;
  }

  async function start() {
    if (started && ctx && soundOn()) { ramp = performance.now(); glide(master, 1, 0.1); } // back in through the door: fade in again
    if (started || !soundOn()) return; started = true;
    prime(); if (!ctx) return;
    ctx.resume(); // inside the door click: the browser lets sound start now
    master = ctx.createGain(); bindGain(ctx, master); master.connect(ctx.destination);
    const wrap = ctx.createGain(); wrap.gain.value = 1; wrap.connect(master); master = wrap; // mute switch sits under the master volume
    music = ctx.createGain(); music.gain.value = 0; music.connect(master);
    hall = ctx.createGain(); hall.gain.value = 0; hall.connect(master);
    // footsteps: cut the low rumble, a touch of heel, even out loud and soft steps
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160;
    const pres = ctx.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 3200; pres.Q.value = 0.9; pres.gain.value = 2;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -26; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.12;
    steps = ctx.createGain(); steps.gain.value = 0;
    hp.connect(pres).connect(comp).connect(steps).connect(master);
    ramp = performance.now(); // the fade-in counts from the door, even if the files are still arriving
    const p = where(); px = p.x; pz = p.z; last = performance.now(); raf = requestAnimationFrame(tick);
    if (!(await ready) || !ctx) return;
    const [m, h, st] = bufs;
    loop(m, music); loop(h, hall); stepSrc = loop(st, hp, true);
  }

  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.max(0.001, (now - last) / 1000); last = now;
    const p = where(), d = Math.hypot(p.x - px, p.z - pz) / dt; px = p.x; pz = p.z;
    speed += (Math.min(d, 4) - speed) * Math.min(1, dt * 8);
    // walking: you move, or the character is walking you in through the door ('move')
    const walking = (speed > 0.35 || p.mode === 'move') && p.mode !== 'view';
    const up = Math.min(1, (now - ramp) / 3500); glide(hall, HALL * up, 0.3); stepsMax = STEPS * up;
    if (stepSrc) { glide(steps, walking ? stepsMax : 0, walking ? 0.05 : 0.12); stepSrc.playbackRate.setTargetAtTime(Math.max(0.85, Math.min(1.25, 0.8 + speed * 0.2)), ctx!.currentTime, 0.2); }
    // standing at a painting: the music steps back a little
    glide(music, (p.mode === 'view' ? MUSIC * 0.6 : MUSIC) * up, 0.8);
  }

  function setOn(on: boolean) {
    localStorage.setItem(KEY, on ? 'on' : 'off');
    if (on && !started) return start();
    if (ctx && started) glide(master, on ? 1 : 0, 0.2);
  }

  const hush = () => { if (ctx && started) glide(master, 0, 0.7); }; // outside the door: quiet
  const vis = () => { if (!ctx || ctx.state === 'closed') return; if (document.hidden) ctx.suspend(); else ctx.resume(); };
  document.addEventListener('visibilitychange', vis);
  addEventListener('pagehide', () => { cancelAnimationFrame(raf); if (ctx && ctx.state !== 'closed') ctx.close(); ctx = null; started = false; });
  return { prime, start, setOn, hush };
}
