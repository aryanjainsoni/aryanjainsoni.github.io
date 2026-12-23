// The artist's portrait in Chitrashala: left half as a pencil sketch (tone effect only, the face is not altered), right half the photo itself.
// Run: node tools/artist-sketch.mjs  (public/images/me-full.jpg -> public/images/gallery/artist.webp)
import sharp from 'sharp';
const w = 1140, h = 1425, k = 1.5;
const src = await sharp('public/images/me-full.jpg').extract({ left: 110, top: 380, width: 760, height: 950 }).resize(w, h, { kernel: 'lanczos3' }).removeAlpha().png().toBuffer();
const col = await sharp(src).raw().toBuffer(), one = (s) => s.extractChannel(0).raw().toBuffer();
const grey = await sharp(src).greyscale().png().toBuffer(), g = await one(sharp(grey)), soft = await one(sharp(grey).blur(1.6)), inv = await one(sharp(await sharp(grey).blur(1).negate().png().toBuffer()).blur(12));
const n = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); }, clamp = (v) => Math.max(0, Math.min(1, v));
const out = Buffer.alloc(w * h * 3);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const i = y * w + x, v = soft[i] / 255, line = Math.pow(Math.min(1, (g[i] * 0.5 + soft[i] * 0.5) / Math.max(1, 255 - inv[i])), 2.4), wob = Math.sin(y / 47) * 2 + Math.sin(x / 61) * 2;
  const h1 = Math.pow((Math.sin((x + y + wob * 3) * 0.72) + 1) / 2, 1.5) * clamp((0.72 - v) * 1.5) * 74, h2 = Math.pow((Math.sin((x * 0.55 - y + wob * 2) * 0.8) + 1) / 2, 1.5) * clamp((0.38 - v) * 2) * 60;
  let p = Math.max(34, 250 * line - (1 - v) * 58 - (h1 + h2) * (0.7 + n(x, y) * 0.6) + (n(x >> 1, y >> 1) - 0.5) * 16);
  const r = Math.hypot((x / k - 335) / 350, (y / k - 450) / 500), keep = clamp((1.04 - r) / 0.34); p = Math.min(250, p) * keep + 246 * (1 - keep);
  const edge = w * 0.47 + Math.sin(y / 46) * 22 + Math.sin(y / 16 + 1) * 9 + (n(0, y >> 2) - 0.5) * 40, c = clamp((x - edge) / 30);
  [0.985, 0.965, 0.925].forEach((t, q) => { out[i * 3 + q] = Math.round(p * t * (1 - c) + col[i * 3 + q] * c); });
}
console.log(await sharp(out, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 86 }).toFile('public/images/gallery/artist.webp'));
