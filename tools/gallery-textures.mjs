// Builds public/images/gallery/*.webp from Aryan's Gemini masters (~/Documents/Ascent_Gallery, not in the repo).
// Run: node tools/gallery-textures.mjs
import sharp from 'sharp';
import { homedir } from 'node:os';
const SRC = homedir() + '/Documents/Ascent_Gallery/', OUT = 'public/images/gallery/';
const raw = async (f) => { const { data, info } = await sharp(SRC + f).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
const img = (o, ch = 3) => sharp(o.d, { raw: { width: o.w, height: o.h, channels: ch } });
// cover a spot (the generator's corner mark) with another part of the same picture, soft edge
function patch(o, cx, cy, r, from) {
  const src = Buffer.from(o.d);
  for (let y = Math.max(0, cy - r); y < Math.min(o.h, cy + r); y++) for (let x = Math.max(0, cx - r); x < Math.min(o.w, cx + r); x++) {
    const k = Math.min(1, Math.max(0, (1 - Math.max(Math.abs(x - cx), Math.abs(y - cy)) / r) * 4));
    const [sx, sy] = from(x, y), a = (y * o.w + x) * 3, b = (Math.round(sy) * o.w + Math.round(sx)) * 3;
    for (let c = 0; c < 3; c++) o.d[a + c] = src[a + c] * (1 - k) + src[b + c] * k;
  }
}
const floor = await raw('tex-1-floor.webp');
patch(floor, 1890, 1890, 72, (x, y) => [x, y - 190]);
await img(floor).resize(1024, 1024).webp({ quality: 80 }).toFile(OUT + 'floor.webp');
const wall = await raw('tex-2-wall.webp');
patch(wall, 1890, 1890, 90, (x, y) => [x - 220, y - 30]);
await img(wall).resize(1024, 1024).modulate({ brightness: 0.92, saturation: 0.8 }).webp({ quality: 78 }).toFile(OUT + 'wall.webp');
const door = await raw('tex-4-door.webp');
patch(door, 1245, 1912, 60, (x, y) => [door.w - 1 - x, y]);
await img(door).resize(1024, 1536, { fit: 'fill' }).webp({ quality: 82 }).toFile(OUT + 'door.webp');

// arch: cut out the green, crop pillar-centre to pillar-centre so bays repeat
const a = await raw('tex-3-arch-v2.webp');
patch(a, 1403, 1904, 70, (x, y) => [a.w - 1 - x, y]);
const X0 = 148, W = 1204, o = { w: W, h: a.h, d: Buffer.alloc(W * a.h * 4) };
for (let y = 0; y < a.h; y++) for (let x = 0; x < W; x++) {
  const i = (y * a.w + x + X0) * 3, j = (y * W + x) * 4; let r = a.d[i], g = a.d[i + 1], b = a.d[i + 2];
  const over = g - Math.max(r, b); let al = 255 * (1 - Math.min(1, Math.max(0, (over - 12) / 90)));
  if (over > 0) g = Math.max(r, b);
  if (al < 250 && al > 0) { r = r * 0.6 + 28; g = r * 0.62; b = r * 0.55; }
  if (al < 4) { r = 70; g = 38; b = 32; }
  if (y > 1938 && x > 268 - X0 && x < 1232 - X0) al = 0;
  o.d[j] = r; o.d[j + 1] = g; o.d[j + 2] = b; o.d[j + 3] = al;
}
await img(o, 4).resize(1024, 1700, { fit: 'fill' }).webp({ quality: 84, alphaQuality: 90 }).toFile(OUT + 'arch.webp');
// opening outline (0..1 from left / from top), for the thickness of the stone
const line = [];
for (let x = 0; x < W; x += 6) { let y = 0; while (y < a.h && o.d[(y * W + x) * 4 + 3] > 128) y++; if (y < a.h * 0.6) line.push([+(x / W).toFixed(4), +(y / a.h).toFixed(4)]); }
console.log(JSON.stringify(line));
