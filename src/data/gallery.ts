// CHITRASHALA — Aryan's drawings. One entry per artwork, shown in the 3D museum (/chitrashala/) and in the list under it.
// Add a drawing: master into ~/Documents/Ascent_Gallery/drawings, a line in tools/gallery-art.mjs (makes public/images/gallery/art/<id>.webp),
// then an entry in ART (w/h = pixel size). With a `year` it hangs in that year's hall (the gate appears by itself);
// without one it waits in the entrance hall. FRONT below picks the first, latest, best and newspaper pieces. Titles are chosen together with Aryan;
// `date` (optional, e.g. '14 July 2024') is shown on the plaque instead of the year. Year, date, medium and age come only from him (leave them out until he tells them).
export type Art = { id: string; title: string; year?: string; date?: string; medium?: string; age?: string; story?: string; src: string; full?: string; w: number; h: number; empty?: boolean; at?: string; sign?: string; prop?: 'cloth' | 'desk' | 'artist' | 'peacock' | 'steps' | 'map'; plate?: string }; // full = every pixel, loaded for the close-up · at = place in the entrance hall (E easel, L/R side bay, D beside the door) · sign = brass sign above it
const pic = (id: string) => `/images/gallery/art/${id}.webp`;

export const ART: Art[] = [
  { id: 'crimson-moon', title: 'Crimson Moon', year: '2024', date: '14 July 2024', story: 'A reindeer leaps across a glowing red sky, caught for a second in front of the moon, while snow settles on a quiet blue hill.', src: pic('crimson-moon'), full: pic('crimson-moon-full'), w: 1161, h: 1800 },
  { id: 'quiet-in-red', title: 'Quiet in Red', year: '2024', date: '10 February 2024', story: 'A woman folds her arms around herself and turns her face away. Only black, white and the red of her saree; the edges drip and splinter around her.', src: pic('quiet-in-red'), full: pic('quiet-in-red-full'), w: 1350, h: 1800 },
];

// Entrance hall: ids from ART, chosen by Aryan. Empty = the frame waits.
export const FRONT: { first?: string; latest?: string; best: string[]; news: Art[]; steps: string[] } = { best: [], news: [], steps: [] }; // steps: 4 photos of one drawing being made

// frames that are still waiting: a blank canvas (or blank newsprint), so nothing here can be mistaken for a drawing of his
function empty(id: string, o: Partial<Art> & { news?: boolean } = {}, tall = true): Art {
  const { news, ...rest } = o, w = tall ? 600 : 800, h = tall ? 800 : 600, x = w / 2, y = h / 2;
  const petals = Array.from({ length: 8 }, (_, k) => `<path d="M0-12Q12-34 0-58Q-12-34 0-12" transform="rotate(${k * 45})"/>`).join('');
  const lines = news ? `<g stroke="#a79f8e" stroke-width="3">${Array.from({ length: 13 }, (_, k) => [0, 1, 2].map((c) => `<path d="M${50 + c * 175} ${545 + k * 17}h${k % 6 === 5 ? 90 : 150}"/>`).join('')).join('')}</g><path d="M50 60h500M50 128h500" stroke="#6d675b" stroke-width="4"/><rect x="50" y="155" width="500" height="360" fill="none" stroke="#a79f8e" stroke-width="3"/>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${news ? '#d9d3c4' : '#e9e1d0'}"/>${lines}<g fill="none" stroke="#b08c52" stroke-width="2.5" transform="translate(${x} ${news ? 300 : y - 34})">${petals}</g><text x="${x}" y="${news ? 420 : y + 84}" text-anchor="middle" font-family="Georgia,serif" font-size="34" fill="#8a6c3d">Coming soon</text></svg>`;
  return { id, title: 'Coming soon', story: 'This frame is waiting for the next drawing.', src: 'data:image/svg+xml,' + encodeURIComponent(svg), w, h, empty: true, ...rest };
}

export type Gate = { id: string; plate: string; sub: string; open: boolean };
export type Hall = { id: string; title: string; arts: Art[]; gates: Gate[]; map: Gate[] }; // map: every year, for the brass plan on the wall
const find = (id?: string) => ART.find((a) => a.id === id);
const yearOf = (a: Art) => a.year?.slice(0, 4);

const planOf = (at: string) => empty('map', { at, sign: 'Plan of the halls', title: 'Plan of the halls', story: 'Pick a year to go straight to its hall.', prop: 'map' });
const PEACOCK = empty('peacock', { at: 'D1', title: 'Dancing peacock', story: 'Bronze and enamel, like the two peacocks on the golden door beside it.', prop: 'peacock' });

function entrance(): Hall {
  const now = new Date().getFullYear(), loose = ART.filter((a) => !yearOf(a)), easel = [...loose, ...ART.filter(yearOf)]; // the two easels by the door are never empty: drawings without a year first, then the others (which also hang in their year's hall)
  const slot = (a: Art | undefined, at: string, sign: string, story: string): Art => (a ? { ...a, at, sign } : empty(at, { at, sign, title: sign, story }));
  const arts: Art[] = [
    ...['E0', 'E1'].map((at, i) => (easel[i] ? { ...easel[i], at } : empty(at, { at }))), // a third drawing without a year borrows a "best three" frame until its year is known
    slot(find(FRONT.first), 'R1', 'The first drawing', 'This frame is kept for the very first one.'), slot(find(FRONT.latest), 'R2', 'The latest drawing', 'The newest drawing will always hang here.'),
    ...[0, 1, 2].map((i) => !find(FRONT.best[i]) && loose[i + 2] ? { ...loose[i + 2], at: `R${i + 3}` } : slot(find(FRONT.best[i]), `R${i + 3}`, `Best three: ${['I', 'II', 'III'][i]}`, 'One of my three favourites will hang here.')),
    ...[0, 1, 2].map((i) => (FRONT.news[i] ? { ...FRONT.news[i], at: `L${i + 1}`, sign: 'In the newspaper' } : empty(`L${i + 1}`, { at: `L${i + 1}`, sign: 'In the newspaper', title: 'In the newspaper', story: 'A newspaper page with one of my drawings will hang here.', news: true }))),
    empty('next', { at: 'L4', sign: 'The next drawing', title: 'The next drawing', story: 'Covered for now. The cloth comes off when a new drawing is ready.', prop: 'cloth' }),
    empty('steps', { at: 'R0', sign: 'How a drawing is made', title: 'How a drawing is made', story: 'One drawing in four steps, from the first pencil line to the finished piece. The photos are on their way.', prop: 'steps' }),
    planOf('L0'),
    empty('artist', { at: 'D0', title: 'Aryan Jain', plate: 'Aryan Jain', story: 'The hand behind every drawing in these halls.', prop: 'artist', src: '/images/gallery/artist.webp', w: 1140, h: 1425 }),
    PEACOCK,
    empty('desk', { at: 'L5', title: 'The desk', story: 'Paper, pencils and a lamp, ready for the next idea.', prop: 'desk' }),
  ];
  const gates = allGates(now);
  return { id: '', title: 'Entrance hall', arts: [...arts.filter((a) => !a.empty), ...arts.filter((a) => a.empty)], gates, map: gates };
}
function allGates(now = new Date().getFullYear()): Gate[] {
  const years = [...new Set([...ART.map(yearOf).filter((y): y is string => !!y), String(now)])].sort().reverse();
  const count = (y: string) => ART.filter((a) => yearOf(a) === y).length;
  // far wall, in this order: centre, left, right
  const gates: Gate[] = [...years.map((y) => ({ id: y, plate: y, sub: count(y) ? `${count(y)} drawing${count(y) > 1 ? 's' : ''}` : 'Waiting for its first drawing', open: true }))];
  if (years.length < 2) gates.push({ id: 'earlier', plate: 'Earlier years', sub: 'Opening soon', open: false });
  gates.push({ id: String(now + 1), plate: String(now + 1), sub: `Opens 1 January ${now + 1}`, open: false });
  return gates;
}
function year(y: string): Hall {
  const mine = ART.filter((a) => yearOf(a) === y), sides = Math.max(4, Math.ceil((mine.length - 5) / 2)), n = 5 + sides * 2; // 2 easels + far wall + both sides
  return { id: y, title: y, arts: [...mine, ...Array.from({ length: Math.max(0, n - mine.length) }, (_, i) => empty(`${y}-${i}`, {}, i % 3 !== 1)), planOf('D0'), PEACOCK], gates: [], map: allGates() };
}
export const hall = (id = ''): Hall => (id ? year(id) : entrance());
