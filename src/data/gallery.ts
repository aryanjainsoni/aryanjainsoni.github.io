// CHITRASHALA — Aryan's drawings. One entry per artwork, shown in the 3D museum (/chitrashala/) and in the list under it.
// Add a drawing: put the cleaned photo in public/images/gallery/art/<id>.webp, then add an entry to ART (w/h = pixel size).
// Title, year and story are always agreed with Aryan first. Never invent them.
export type Art = { id: string; title: string; year?: string; medium?: string; age?: string; story?: string; src: string; w: number; h: number; mount?: 'wall' | 'easel'; sample?: boolean };

export const ART: Art[] = [];

// ---- sample pictures: only fill empty frames until the real drawings arrive ----
const PAL = [['#efe4cf', '#d2552f', '#1f4e5a', '#e0a83a', '#1b1a19'], ['#e9e3d8', '#22396b', '#e2b33c', '#b23a3a', '#161616'], ['#f0e7da', '#2d6a5e', '#e58a5b', '#35284a', '#1d1b1a'], ['#ece6da', '#7d2f45', '#e9b7a0', '#2c4f6b', '#191817']];
function sample(i: number): Art {
  let s = i * 7919 + 17; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647), n = (a: number, b: number) => Math.round(a + r() * (b - a));
  const tall = i % 3 !== 1, w = tall ? 600 : 800, h = tall ? 800 : 600, p = PAL[i % PAL.length]; let g = '';
  for (let k = 0; k < 4; k++) g += `<rect x="${n(0, w * 0.7)}" y="${n(0, h * 0.7)}" width="${n(90, w * 0.5)}" height="${n(90, h * 0.5)}" fill="${p[1 + (k % 4)]}" opacity="${k ? 0.92 : 1}"/>`;
  g += `<circle cx="${n(150, w - 150)}" cy="${n(150, h - 150)}" r="${n(60, 150)}" fill="${p[1 + (i % 3)]}"/>`;
  for (let k = 0; k < 3; k++) g += `<path d="M${n(0, w)} ${n(0, h)}C${n(0, w)} ${n(0, h)} ${n(0, w)} ${n(0, h)} ${n(0, w)} ${n(0, h)}" fill="none" stroke="${p[4]}" stroke-width="${n(3, 12)}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${p[0]}"/>${g}</svg>`;
  return { id: `frame-${i + 1}`, title: `Frame ${i + 1}`, medium: 'Reserved for a drawing', story: 'This frame is waiting for one of my drawings. The picture inside is only a sample.', src: 'data:image/svg+xml,' + encodeURIComponent(svg), w, h, sample: true };
}
const MIN = 17; // 6 bays on each side + 3 on the far wall + 2 easels
export const gallery: Art[] = [...ART, ...Array.from({ length: Math.max(0, MIN - ART.length) }, (_, i) => sample(i))];
