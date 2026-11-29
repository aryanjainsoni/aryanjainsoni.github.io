// Ascent brand (29 Nov 2026): the copper "rising peaks" emblem Aryan made in Gemini.
// Masters live in brand-src/ (not deployed). This script builds every web asset from them:
//   node tools/brand-icons.mjs        (run from the repo root)
// brand-src/master-cut.webp / object-cut.webp = the emblem with the black background removed (Apple Vision cut-out).
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const SRC = 'brand-src', OUT = 'public';
const BG = '#0b0807';
// the emblem sits in the same place in every 1024² master: this square holds it + the star above the apex
const SQ = { left: 42, top: 40, width: 940, height: 940 };

// ---- header logo: 2 layers (the metal emblem + its light), animated in CSS (Base.astro) ----
await sharp(`${SRC}/master-cut.webp`).extract(SQ).resize(192).webp({ quality: 90, alphaQuality: 100 }).toFile(`${OUT}/brand/emblem.webp`);
await sharp(`${SRC}/glow.webp`).extract(SQ).resize(192).webp({ quality: 86 }).toFile(`${OUT}/brand/emblem-aura.webp`);
await sharp(`${SRC}/master-cut.webp`).extract(SQ).resize(512).webp({ quality: 90, alphaQuality: 100 }).toFile(`${OUT}/brand/emblem-512.webp`);

// ---- app icons: the glowing master on near-black ----
const master = await sharp(`${SRC}/master.webp`).extract(SQ).toBuffer();
const tile = async (size, inner, radius = 0) => {
  const art = await sharp(master).resize(Math.round(size * inner)).toBuffer();
  const off = Math.round((size - size * inner) / 2);
  const mask = radius ? Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="#fff"/></svg>`) : null;
  let img = sharp({ create: { width: size, height: size, channels: 4, background: BG } }).composite([{ input: art, left: off, top: off, blend: 'screen' }]);
  const buf = await img.png().toBuffer();
  return mask ? sharp(buf).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer() : buf;
};
writeFileSync(`${OUT}/icons/apple-touch-icon.png`, await tile(180, 0.92));
writeFileSync(`${OUT}/icons/icon-192.png`, await tile(192, 0.96, 40));
writeFileSync(`${OUT}/icons/icon-512.png`, await tile(512, 0.96, 106));
writeFileSync(`${OUT}/icons/icon-maskable-512.png`, await tile(512, 0.72));

// ---- favicon: the flat copper version (stays readable at 16–32 px) ----
const flat = await sharp(`${SRC}/flat.webp`).trim({ threshold: 40 }).toBuffer();
const favTile = async (size) => {
  const art = await sharp(flat).resize(Math.round(size * 0.86), Math.round(size * 0.86), { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  const off = Math.round(size * 0.07);
  const buf = await sharp({ create: { width: size, height: size, channels: 4, background: BG } }).composite([{ input: art, left: off, top: off, blend: 'screen' }]).png().toBuffer();
  const r = Math.round(size * 0.22);
  return sharp(buf).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" fill="#fff"/></svg>`), blend: 'dest-in' }]).png().toBuffer();
};
const f32 = await favTile(32), f64 = await favTile(64);
writeFileSync(`${OUT}/icons/favicon-32.png`, f32);
// favicon.svg = the 64px PNG wrapped in SVG (keeps the existing <link rel="icon" type="image/svg+xml">)
writeFileSync(`${OUT}/favicon.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><image width="64" height="64" href="data:image/png;base64,${f64.toString('base64')}"/></svg>`);
const h = Buffer.alloc(22); h.writeUInt16LE(0, 0); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4);
h.writeUInt8(32, 6); h.writeUInt8(32, 7); h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(f32.length, 14); h.writeUInt32LE(22, 18);
writeFileSync(`${OUT}/favicon.ico`, Buffer.concat([h, f32]));

// ---- social share image 1200x630: the wordmark (emblem + ARYAN JAIN · ASCENT) on black with a copper haze ----
const word = await sharp(`${SRC}/wordmark.webp`).resize(1080).toBuffer();
const wm = await sharp(word).metadata();
const haze = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><radialGradient id="g" cx="24%" cy="48%" r="45%"><stop offset="0" stop-color="#e0703a" stop-opacity=".18"/><stop offset="1" stop-color="#e0703a" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="630" fill="url(#g)"/>
<text x="600" y="560" text-anchor="middle" font-family="Inter, Helvetica, Arial, sans-serif" font-size="22" letter-spacing="6" fill="#a8896a">ARYANJAINSONI.GITHUB.IO</text></svg>`);
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#000' } })
  .composite([{ input: word, left: 60, top: Math.round((600 - wm.height) / 2) - 10, blend: 'screen' }, { input: haze }])
  .png({ compressionLevel: 9 }).toFile(`${OUT}/brand/share-2026.png`); // rename (and update Base.astro) whenever it changes: chat apps cache by URL
console.log('brand assets built');
