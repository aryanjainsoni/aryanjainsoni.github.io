// CHITRASHALA — Aryan's drawings. One entry per artwork, shown in the 3D museum (/chitrashala/) and in the list under it.
// Add a drawing: master into ~/Documents/Ascent_Gallery/drawings, a line in tools/gallery-art.mjs (makes public/images/gallery/art/<id>.webp),
// then an entry in ART (w/h = pixel size). First ones hang nearest the door. Titles are chosen together with Aryan;
// year, medium and age come only from him (leave them out until he tells them).
export type Art = { id: string; title: string; year?: string; medium?: string; age?: string; story?: string; src: string; full?: string; w: number; h: number; empty?: boolean }; // full = every pixel, loaded for the close-up
const pic = (id: string) => `/images/gallery/art/${id}.webp`;

export const ART: Art[] = [
  { id: 'crimson-moon', title: 'Crimson Moon', story: 'A reindeer leaps across a glowing red sky, caught for a second in front of the moon, while snow settles on a quiet blue hill.', src: pic('crimson-moon'), full: pic('crimson-moon-full'), w: 1161, h: 1800 },
  { id: 'quiet-in-red', title: 'Quiet in Red', story: 'A woman folds her arms around herself and turns her face away. Only black, white and the red of her saree; the edges drip and splinter around her.', src: pic('quiet-in-red'), full: pic('quiet-in-red-full'), w: 1350, h: 1800 },
];

// frames that are still waiting: a blank canvas, so nothing here can be mistaken for a drawing of his
function empty(i: number): Art {
  const tall = i % 3 !== 1, w = tall ? 600 : 800, h = tall ? 800 : 600, x = w / 2, y = h / 2;
  const petals = Array.from({ length: 8 }, (_, k) => `<path d="M0-12Q12-34 0-58Q-12-34 0-12" transform="rotate(${k * 45})"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#e9e1d0"/><g fill="none" stroke="#b08c52" stroke-width="2.5" transform="translate(${x} ${y - 34})">${petals}</g><text x="${x}" y="${y + 84}" text-anchor="middle" font-family="Georgia,serif" font-size="34" fill="#8a6c3d">Coming soon</text></svg>`;
  return { id: `frame-${i + 1}`, title: 'Coming soon', story: 'This frame is waiting for the next drawing.', src: 'data:image/svg+xml,' + encodeURIComponent(svg), w, h, empty: true };
}
const MIN = 17; // 6 bays on each side + 3 on the far wall + 2 easels
export const gallery: Art[] = [...ART, ...Array.from({ length: Math.max(0, MIN - ART.length) }, (_, i) => empty(ART.length + i))];
