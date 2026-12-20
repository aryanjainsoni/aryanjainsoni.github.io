// CHITRASHALA drawings: master photo → web picture. Only crops the photo edge and covers the generator's corner star with the
// paint right next to it; the drawing itself is never touched. Add a line per drawing, then: node tools/gallery-art.mjs <masters folder>
import sharp from 'sharp'; import path from 'path';
const LIST = [ // star: [centre x, centre y, half size], from: where the covering patch is copied from (dx, dy)
  { id: 'crimson-moon', file: '01-crimson-moon.png', cropRight: 12, star: [1487, 2348, 62], from: [-150, 0] },
  { id: 'quiet-in-red', file: '02-quiet-in-red.png', star: [1637, 2192, 72], from: [0, -190] },
];
for (const a of LIST) {
  const f = path.join(process.argv[2], a.file), m = await sharp(f).metadata(), [x, y, r] = a.star, n = r * 2;
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}"><defs><radialGradient id="g"><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="${n}" height="${n}" fill="url(#g)"/></svg>`);
  const patch = await sharp(f).extract({ left: x - r + a.from[0], top: y - r + a.from[1], width: n, height: n }).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const whole = await sharp(f).composite([{ input: patch, left: x - r, top: y - r }]).png().toBuffer();
  const art = await sharp(whole).extract({ left: 0, top: 0, width: m.width - (a.cropRight || 0), height: m.height }).removeAlpha().png().toBuffer();
  // <id>.webp hangs in the hall (a touch of sharpening makes up for the shrinking); <id>-full.webp has every pixel, for close-up and "Full size"
  const out = await sharp(art).resize({ width: 1400, height: 1800, fit: 'inside' }).sharpen({ sigma: 0.6 }).webp({ quality: 88, smartSubsample: true }).toFile(`public/images/gallery/art/${a.id}.webp`);
  const full = await sharp(art).webp({ quality: 92, smartSubsample: true }).toFile(`public/images/gallery/art/${a.id}-full.webp`);
  console.log(a.id, out.width, out.height, out.size >> 10, 'KB · full', full.width, full.height, full.size >> 10, 'KB');
}
