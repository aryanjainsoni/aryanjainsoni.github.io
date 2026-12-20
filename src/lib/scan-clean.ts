// Enlarges a grey picture (or a part) and evens out its light, always dark text on white. Own code, because browsers blur while enlarging and the reader then misses small names.
const cubic = (x: number) => { x = Math.abs(x); return x < 1 ? 1.5 * x * x * x - 2.5 * x * x + 1 : x < 2 ? -0.5 * x * x * x + 2.5 * x * x - 4 * x + 2 : 0; };
function weights(from: number, to: number) { // for every new pixel: which old ones, and how much of each
  const s = from / to, f = Math.max(1, s), n = Math.ceil(f * 2) * 2 + 1, at = new Int32Array(to * n), w = new Float32Array(to * n);
  for (let i = 0; i < to; i++) { const c = (i + 0.5) * s - 0.5, a = Math.ceil(c - f * 2); let sum = 0; for (let j = 0; j < n; j++) { const v = cubic((a + j - c) / f); w[i * n + j] = v; sum += v; at[i * n + j] = Math.min(from - 1, Math.max(0, a + j)); } for (let j = 0; j < n; j++) w[i * n + j] /= sum; }
  return { n, at, w };
}
type Grey = ArrayLike<number>;
function resize(src: Grey, sw: number, sh: number, W: number, H: number) {
  const x = weights(sw, W), y = weights(sh, H), mid = new Float32Array(W * sh), out = new Float32Array(W * H);
  for (let r = 0; r < sh; r++) for (let i = 0; i < W; i++) { let v = 0; for (let j = i * x.n, e = j + x.n; j < e; j++) v += src[r * sw + x.at[j]] * x.w[j]; mid[r * W + i] = v; }
  for (let i = 0; i < H; i++) for (let j = i * y.n, e = j + y.n, o = i * W; j < e; j++) { const k = y.w[j], a = y.at[j] * W; if (k) for (let c = 0; c < W; c++) out[o + c] += mid[a + c] * k; }
  return out;
}
export function cleanGrey(src: Grey, sw: number, sh: number, W: number, H: number): Uint8ClampedArray {
  const blur = (by: number) => { const w = Math.max(1, W >> by), h = Math.max(1, H >> by); return resize(resize(src, sw, sh, w, h), w, h, W, H); };
  const a = resize(src, sw, sh, W, H), near = blur(5), wide = blur(7), o = new Uint8ClampedArray(W * H);
  for (let i = 0; i < o.length; i++) { let v = a[i], u = near[i]; if (wide[i] < 105) { v = 255 - v; u = 255 - u; } o[i] = (v / Math.max(40, u)) * 235; } // wide: is this whole area dark? (big white letters must not fool it)
  return o;
}
