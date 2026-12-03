// Shared engine for the real-time 3D effects (fire.ts = Sādhana's flames, magic.ts = what flies out of the Khazānā).
// A WebGL canvas lies over a CSS-3D object as a NON-rotating sibling. Every frame we read the object's live CSS rotation and
// perspective, so each canvas pixel becomes an exact ray in the object's own space (1 = its width, y down, 0 = its centre).
// Markup: <el data-…> holds the rotating element(s) [data-fire-rot] and <canvas data-fire-c>. CSS numbers on the host:
// --W width, --persp perspective, --fz the canvas translateZ, --oy offset from the perspective centre, --zm CSS zoom.
// Starts only when first seen, pauses off-screen, drops resolution on a slow GPU, one still frame for reduced-motion / calm.
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
export const NOISE = `uniform sampler2D N; float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec2 u=i.xy+vec2(37.,17.)*i.z+f.xy; vec2 g=texture2D(N,(u+.5)/256.).yx; return mix(g.x,g.y,f.z); }`;
export type Frame = { gl: WebGLRenderingContext; U: Record<string, WebGLUniformLocation | null>; T: number; dt: number; big: boolean; host: HTMLElement; calm: boolean };
export const hash = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
/** frame() sets the effect's own uniforms; return false = nothing to draw now */
export function volume(host: HTMLElement, full: boolean, FS: string, names: string[], frame: (f: Frame) => boolean | void) {
  const cv = host.querySelector<HTMLCanvasElement>('[data-fire-c]'), rots = [...host.querySelectorAll<HTMLElement>('[data-fire-rot]')];
  if (!cv || !rots.length) return;
  let gl: WebGLRenderingContext | null = null, U: Frame['U'] = {}, dead = false;
  const init = () => {
    gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) { dead = true; return; }
    const g = gl, sh = (t: number, s: string) => { const o = g.createShader(t)!; g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.warn('fire', g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram()!; g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) { dead = true; return; }
    g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    // 256² noise; green = red shifted by (37,17), so one lookup gives two z-slices of 3D noise
    const R = new Uint8Array(65536).map(() => Math.random() * 256), px = new Uint8Array(262144);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4; px[i] = R[y * 256 + x]; px[i + 1] = R[((y - 17) & 255) * 256 + ((x - 37) & 255)]; px[i + 3] = 255; }
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 256, 256, 0, g.RGBA, g.UNSIGNED_BYTE, px);
    for (const [k, w] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.REPEAT]]) g.texParameteri(g.TEXTURE_2D, k, w);
    U = Object.fromEntries(['T', 'S', 'Z', 'E', 'M', 'J', 'PX', ...names].map((n) => [n, g.getUniformLocation(pr, n)]));
  };
  let q = 1.7, slow = 0; // canvas pixels per CSS pixel; drops by itself on a slow GPU
  let seen = false, raf = 0, wait = 0, last = 0, T = Math.random() * 50, clean = false, drawn = false, gap = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const draw = (now: number) => {
    if (!gl) init(); if (dead || !gl) return;
    // save the GPU: the small header icon rests while the window is not in focus (never the Explore grid: some phones report no focus and its CSS lid keeps moving), ~12 fps for a small resting icon, ~30 fps otherwise
    if (drawn && !full && !document.hasFocus() && !host.closest('a')?.matches(':hover, .open')) { wait = window.setTimeout(() => { raf = requestAnimationFrame(draw); }, 400); return; }
    if (drawn && now - last < gap) { raf = requestAnimationFrame(draw); return; }
    const cs = getComputedStyle(host), num = (k: string) => parseFloat(cs.getPropertyValue(k)) || 0, W = num('--W'), persp = num('--persp') || 900, zm = num('--zm') || 1;
    const tf = new DOMMatrix(cs.transform === 'none' ? '' : cs.transform), s = tf.a || 1, big = full || s > .3;
    const calm = still.matches || document.documentElement.classList.contains('calm');
    if (!calm) raf = requestAnimationFrame(draw);
    const dt = now - last; last = now; gap = big ? (full ? 31 : 15) : 78;
    if (big) { slow += dt > 55 ? 1 : slow > 0 ? -.5 : 0; if (slow > 30 && q > 1.1) { q -= .2; slow = 0; } }
    T += Math.min(dt, 100) / 1000;
    if (frame({ gl, U, T, dt: Math.min(dt, 100) / 1000, big, host, calm }) === false) { if (!clean) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); clean = true; } return; }
    clean = false; drawn = true;
    const box = cv.offsetWidth, n = Math.min(900, Math.round(box * zm * (big && !full ? 1 : s) * Math.min(devicePixelRatio || 1, s < .3 ? 2 : zm > 1 ? Math.min(q, 1.4) : q)));
    if (Math.abs(cv.width - n) > 2 && (big || s < .25)) { cv.width = cv.height = Math.max(48, n); gl.viewport(0, 0, cv.width, cv.height); }
    const m = new DOMMatrix(); for (const r of rots) { const c = getComputedStyle(r).transform; if (c !== 'none') m.multiplySelf(new DOMMatrix(c)); } m.invertSelf();
    gl.uniform1f(U.T, T % 400); gl.uniform1f(U.S, box / 2 / W); gl.uniform1f(U.Z, num('--fz') / W); gl.uniform1f(U.PX, box / W / cv.width);
    gl.uniform3f(U.E, -tf.e / s / W, -(tf.f + num('--oy')) / s / W, persp / W); gl.uniform2f(U.J, (T * 61) % 97, (T * 37) % 89);
    gl.uniformMatrix3fv(U.M, false, [m.m11, m.m12, m.m13, m.m21, m.m22, m.m23, m.m31, m.m32, m.m33]);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  new IntersectionObserver((es) => { const v = es[es.length - 1].isIntersecting; if (v === seen) return; seen = v; cancelAnimationFrame(raf); clearTimeout(wait); if (v) { last = performance.now() - 33; raf = requestAnimationFrame(draw); } }).observe(cv);
}
