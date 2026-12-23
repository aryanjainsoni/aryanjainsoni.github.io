// CHITRASHALA, special pieces made in code: the peacock, the artist's portrait, the plan of the halls.
// Each one gets `add` (puts a mesh into the niche and makes it clickable) and returns the size of its close-up view.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Gate } from '../data/gallery';

export type Kit = {
  add(geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x?: number, y?: number, z?: number, rx?: number, rz?: number): THREE.Mesh;
  put(o: THREE.Object3D): void; sign(w: number, h: number, big: string, sub?: string): THREE.Mesh; tex(url: string, colour: boolean): THREE.Texture;
  pic(el: HTMLCanvasElement): THREE.CanvasTexture; env: THREE.Texture | null; brass: THREE.Material; walnut: THREE.Material; small: boolean; depth: number;
};
type View = { y: number; w: number; h: number };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const el = document.createElement('canvas'); el.width = Math.round(w); el.height = Math.round(h); draw(el.getContext('2d')!); return el; };
const join = (l: THREE.BufferGeometry[]) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)))!;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }; // the same "random" every visit
const soft = (k: Kit, w: number, h: number, a: number) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: k.pic(paint(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); })) }));

// ---------- the dancing peacock ----------
// Aryan's picture, split by tools/peacock_layers.py into a tail and a body. Both are pushed out by their height maps:
// the tail is a shallow bowl of cast bronze with a real edge, the bird stands in front of it, round on both sides.
export function peacock(k: Kit): View {
  const px = 0.00206, W = 920 * px, H = 872 * px, Y = 0.864 + (945 - 520) * px, U = '/images/gallery/peacock-', n = k.small ? 0.6 : 1;
  const layer = (name: string, top: number, o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ map: k.tex(U + name + '.webp', true), normalMap: k.tex(U + name + '-n.webp', false), displacementMap: k.tex(U + name + '-h.webp', false), displacementScale: top * px, alphaTest: 0.5, envMap: k.env, envMapIntensity: 1.1, ...o });
  const bronze = layer('tail', 40, { metalness: 0.45, roughness: 0.42, emissive: 0xffffff, emissiveIntensity: 0.32 }); bronze.emissiveMap = bronze.map;
  const bowl = new THREE.PlaneGeometry(W, H, Math.round(110 * n), Math.round(104 * n)), p = bowl.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i) + 120 * px) / (450 * px); p.setZ(i, 0.17 * r * r); } // cups towards the visitor, like a real display
  const rim = new THREE.MeshBasicMaterial({ map: bronze.map, alphaTest: 0.5, color: 0x4a3a2a, side: THREE.DoubleSide }), z0 = -0.31;
  for (let i = 1; i <= (k.small ? 3 : 5); i++) k.add(bowl, rim, 0, Y, z0 - i * 0.0045); // thickness of the metal
  k.add(bowl, bronze, 0, Y, z0);
  const skin = layer('body', 80, { metalness: 0.3, roughness: 0.34, emissive: 0xffffff, emissiveIntensity: 0.22 }); skin.emissiveMap = skin.map;
  const flat = new THREE.PlaneGeometry(W, H, Math.round(230 * n), Math.round(218 * n)), far = layer('body', 80, { metalness: 0.2, roughness: 0.6, color: 0x8a8a8a, side: THREE.BackSide }); far.displacementScale *= -0.55;
  k.add(flat, far, 0, Y, z0 + 0.085); k.add(flat, skin, 0, Y, z0 + 0.085);

  // plinth: turned white marble with a ring of lotus petals
  const veins = k.pic(paint(512, 512, (c) => { c.fillStyle = '#e4dccd'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 26; i++) { let x = rnd(i) * 512, y = rnd(i + 50) * 512; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 9; j++) { x += (rnd(i * 9 + j) - 0.35) * 90; y += (rnd(i * 5 + j + 9) - 0.4) * 80; c.lineTo(x, y); } c.strokeStyle = `rgba(110,96,84,${0.08 + rnd(i + 7) * 0.22})`; c.lineWidth = 1 + rnd(i + 3) * 5; c.stroke(); } }));
  const marble = new THREE.MeshStandardMaterial({ map: veins, color: 0xa99a86, roughness: 0.42, metalness: 0, envMap: k.env, envMapIntensity: 1.1, vertexColors: true, emissive: 0x30261a, emissiveIntensity: 0.5 });
  const prof = [[0, 0], [0.42, 0], [0.42, 0.07], [0.4, 0.085], [0.4, 0.1], [0.37, 0.13], [0.335, 0.16], [0.32, 0.18], [0.32, 0.2], [0.3, 0.23], [0.29, 0.3], [0.285, 0.45], [0.29, 0.6], [0.3, 0.66], [0.325, 0.69], [0.325, 0.71], [0.36, 0.75], [0.385, 0.79], [0.385, 0.84], [0.375, 0.866], [0, 0.866]];
  { const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 64), p = g.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i), sh = 0.5 + 0.5 * Math.min(1, y / 0.55); c.set([sh, sh * 0.97, sh * 0.93], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); k.add(g, marble, 0, 0, -0.1);
    const petals: THREE.BufferGeometry[] = []; for (let q = 0; q < 24; q++) petals.push(new THREE.SphereGeometry(1, 12, 10).scale(0.042, 0.062, 0.016).rotateX(0.5).translate(0, 0.735, 0.338).rotateY((q / 24) * Math.PI * 2)); const m = marble.clone(); m.vertexColors = false; k.add(join(petals), m, 0, 0, -0.1); }
  const tag = k.sign(0.36, 0.1, 'Dancing peacock'); tag.position.set(0, 0.46, 0.2); k.put(tag);
  const floor = soft(k, 1.35, 1.1, 0.75); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.011, -0.1); floor.renderOrder = 2; k.put(floor); const wall = soft(k, 2.3, 1.9, 0.62); wall.position.set(0.05, 1.62, -k.depth + 0.012); k.put(wall);
  return { y: 1.68, w: 2.2, h: 2.25 };
}

// ---------- the artist: half sketch, half photo, in a slim black gallery frame with a white mount ----------
export function portrait(k: Kit, photo: THREE.Texture, name: string): View {
  const w = 1.36, h = w * 1.25, m = 0.1, f = 0.036, W = w + (m + f) * 2, H = h + (m + f) * 2, Y = 2.2, z = -k.depth;
  const rect = (a: number, b: number) => [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]].map(([x, y]) => new THREE.Vector2(x, y));
  const ring = (a: number, b: number, t: number, d: number, e: number) => { const s = new THREE.Shape(rect(a, b)); s.holes.push(new THREE.Path(rect(a - t * 2, b - t * 2).reverse())); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2 }); };
  const shade = soft(k, W * 1.5, H * 1.4, 0.85); shade.position.set(0.03, Y - 0.09, z + 0.012); k.put(shade);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: k.pic(paint(128, 128, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128); const g = c.createRadialGradient(64, 64, 4, 64, 64, 63); g.addColorStop(0, 'rgba(255,214,160,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); })) })); glow.position.set(0, Y + 0.2, z + 0.008); k.put(glow);
  const black = new THREE.MeshStandardMaterial({ color: 0x15120f, roughness: 0.38, metalness: 0.1, envMap: k.env, envMapIntensity: 0.9 });
  k.add(ring(W, H, f, 0.075, 0.006), black, 0, Y, z + 0.012);
  k.add(ring(W - f * 2 + 0.01, H - f * 2 + 0.01, m + 0.005, 0.012, 0.004), [new THREE.MeshBasicMaterial({ color: 0xe8e5dd, toneMapped: false }), new THREE.MeshBasicMaterial({ color: 0xb9b3a6, toneMapped: false })], 0, Y, z + 0.036); // thick mount with a cut edge
  k.add(new THREE.PlaneGeometry(w + 0.01, h + 0.01), new THREE.MeshBasicMaterial({ map: photo, toneMapped: false }), 0, Y, z + 0.034);
  // a plain printed card, as in a gallery
  const label = k.pic(paint(640, 200, (c) => { c.fillStyle = '#f1ece1'; c.fillRect(0, 0, 640, 200); c.textAlign = 'center'; c.fillStyle = '#221c16'; c.font = '600 66px Georgia, serif'; c.fillText(name, 320, 98, 580); c.fillStyle = '#6b6155'; c.font = '500 34px Inter, sans-serif'; c.fillText('The artist', 320, 154); })), edge = new THREE.MeshStandardMaterial({ color: 0xcfc7b8, roughness: 0.9 });
  k.add(new THREE.BoxGeometry(0.56, 0.175, 0.014), [edge, edge, edge, edge, new THREE.MeshBasicMaterial({ map: label, color: 0xe6e0d4, toneMapped: false }), edge], 0, Y - H / 2 - 0.2, z + 0.016);
  return { y: Y - 0.1, w: W + 0.2, h: H + 0.55 };
}

// ---------- plan of the halls: an old hand-drawn floor map, seen from above, with real walls standing up out of the paper ----------
export function plan(k: Kit, list: Gate[], here: string): View {
  const W = 1.76, H = 1.86, Y = 2.12, px = k.small ? 600 : 900, z0 = -k.depth, paper = z0 + 0.03, X = (x: number) => (x + W / 2) * px, YY = (y: number) => (H / 2 - y) * px, P = (n: number) => n * px;
  const INK = '#4a2c17', RED = '#b3261c', T = 0.022, TALL = 0.055;
  type Room = { id: string; name: string; open: boolean; x: number; y: number; w: number; h: number };
  // rooms: the entrance hall below, one room per year above it, oldest first
  const rows = Math.ceil(list.length / 4), cols = Math.ceil(list.length / rows), gap = 0.05, top = 0.64, low = 0.1, lane = 0.075, rh = (top - low - lane * (rows - 1)) / rows, rw = Math.min(0.5, (1.47 - gap * (cols - 1)) / cols);
  const years: Room[] = list.map((g, i) => { const r = Math.floor(i / cols), n = Math.min(cols, list.length - r * cols), c = i % cols; return { id: g.id, name: g.plate, open: g.open, x: (c - (n - 1) / 2) * (rw + gap), y: low + rh / 2 + r * (rh + lane), w: rw, h: rh }; });
  const hall: Room = { id: '', name: 'Entrance hall', open: true, x: 0, y: -0.35, w: 0.92, h: 0.6 }, hallTop = hall.y + hall.h / 2, hallLow = hall.y - hall.h / 2, gates = cols === 1 ? [0] : cols === 2 ? [-0.2, 0.2] : [-0.29, 0, 0.29], gw = 0.13;
  // the way to each year: out of a gate, across the court, through the door
  const court = (hallTop + low) / 2, ways = years.map((r, i) => { const row = Math.floor(i / cols), c = i % cols, door = r.y - r.h / 2, g = gates[cols > 3 ? (c < cols / 2 - 0.5 ? 0 : c > cols / 2 - 0.5 ? 2 : 1) : Math.min(c, gates.length - 1)], pts: [number, number][] = [[g, hallTop - 0.05], [g, court], ];
    if (row) { const x = -((cols - 1) / 2) * (rw + gap) + (rw + gap) / 2; pts.push([x, court], [x, door - lane / 2]); } pts.push([r.x, row ? door - lane / 2 : court], [r.x, door + 0.035]); return { open: r.open, pts }; });

  // ink and paper
  const draw = (c: CanvasRenderingContext2D) => { const cw = W * px, ch = H * px; c.lineCap = c.lineJoin = 'round';
    const g = c.createRadialGradient(cw / 2, ch * 0.46, 0, cw / 2, ch / 2, ch * 0.72); g.addColorStop(0, '#f0dcb0'); g.addColorStop(0.6, '#dfc08a'); g.addColorStop(0.88, '#b88a52'); g.addColorStop(1, '#6f4725'); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 46; i++) { const x = rnd(i) * cw, y = rnd(i + 77) * ch, r = P(0.03 + rnd(i + 31) * 0.17), s = c.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${i % 3 ? '120,74,32' : '255,240,205'},${0.05 + rnd(i + 9) * 0.1})`); s.addColorStop(1, 'rgba(120,74,32,0)'); c.fillStyle = s; c.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(80,48,20,${rnd(i) * 0.13})`; c.fillRect(rnd(i + 3000) * cw, rnd(i + 6000) * ch, P(0.001 + rnd(i + 11) * 0.005), P(0.0012)); }
    for (const [x1, y1, x2, y2] of [[1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 2 / 3, 1], [0, 0.5, 1, 0.5]]) { const v = x1 === x2; for (const [o, col] of [[0, 'rgba(90,54,24,.28)'], [0.004, 'rgba(255,244,214,.4)']] as const) { c.strokeStyle = col; c.lineWidth = P(0.003); c.beginPath(); c.moveTo(x1 * cw + (v ? P(o) : 0), y1 * ch + (v ? 0 : P(o))); c.lineTo(x2 * cw + (v ? P(o) : 0), y2 * ch + (v ? 0 : P(o))); c.stroke(); } } // fold marks
    c.strokeStyle = 'rgba(74,44,23,.13)'; c.lineWidth = P(0.0016); for (let q = -0.8; q <= 0.81; q += 0.1) { c.beginPath(); c.moveTo(X(q), YY(0.85)); c.lineTo(X(q), YY(-0.85)); c.moveTo(X(-0.8), YY(q)); c.lineTo(X(0.8), YY(q)); c.stroke(); }
    // scale border, as on survey maps
    const e = 0.035, x0 = -W / 2 + e, y0 = -H / 2 + e, bw = W - e * 2, bh = H - e * 2; c.strokeStyle = INK; c.lineWidth = P(0.003); for (const o of [0, 0.02]) c.strokeRect(X(x0 + o), YY(y0 + bh - o), P(bw - o * 2), P(bh - o * 2)); c.fillStyle = INK; for (let i = 0; i < 20; i += 2) { const sx = (bw - 0.04) / 20, sy = (bh - 0.04) / 20; for (const y of [y0 + 0.02, y0 + bh]) c.fillRect(X(x0 + 0.02 + i * sx), YY(y), P(sx), P(0.02)); for (const x of [x0, x0 + bw - 0.02]) c.fillRect(X(x), YY(y0 + 0.02 + (i + 1) * sy), P(0.02), P(sy)); }
    const text = (t: string, x: number, y: number, size: number, col = INK, font = '700 {}px Cinzel, Georgia, serif', max = 2) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font.replace('{}', String(Math.round(P(size)))); c.fillStyle = col; c.fillText(t, X(x), YY(y), P(max)); }, HAND = 'italic 600 {}px Georgia, serif';
    text('Chitrashala', 0, 0.775, 0.1); c.strokeStyle = INK; c.lineWidth = P(0.0035); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 0.42), YY(0.775)); c.bezierCurveTo(X(s * 0.5), YY(0.83), X(s * 0.56), YY(0.72), X(s * 0.66), YY(0.775)); c.stroke(); c.fillStyle = RED; c.beginPath(); c.arc(X(s * 0.685), YY(0.775), P(0.009), 0, 7); c.fill(); }
    // floors
    for (const r of [...years, hall]) { const l = X(r.x - r.w / 2), t = YY(r.y + r.h / 2), w = P(r.w), h = P(r.h); c.save(); c.beginPath(); c.rect(l, t, w, h); c.clip();
      if (r.open) { const f = c.createRadialGradient(l + w / 2, t + h / 2, 0, l + w / 2, t + h / 2, Math.max(w, h) * 0.7); f.addColorStop(0, '#fff3cf'); f.addColorStop(1, '#efc987'); c.fillStyle = f; c.fillRect(l, t, w, h); c.strokeStyle = 'rgba(150,92,40,.2)'; c.lineWidth = P(0.0015); for (let q = 0; q < r.h; q += 0.035) { c.beginPath(); c.moveTo(l, t + P(q)); c.lineTo(l + w, t + P(q)); c.stroke(); } }
      else { c.fillStyle = '#b9945f'; c.fillRect(l, t, w, h); c.strokeStyle = 'rgba(74,44,23,.36)'; c.lineWidth = P(0.0022); for (let q = -r.h; q < r.w; q += 0.024) { c.beginPath(); c.moveTo(l + P(q), t + h); c.lineTo(l + P(q + r.h), t); c.stroke(); } }
      const sh = (gx0: number, gy0: number, gx1: number, gy1: number) => { const s = c.createLinearGradient(gx0, gy0, gx1, gy1); s.addColorStop(0, 'rgba(50,24,8,.6)'); s.addColorStop(1, 'rgba(50,24,8,0)'); c.fillStyle = s; c.fillRect(l, t, w, h); }; sh(l, t, l, t + P(0.07)); sh(l, t, l + P(0.05), t); c.restore(); } // the walls throw a shadow on the floor
    // dotted routes
    for (const w of ways) { c.strokeStyle = w.open ? RED : 'rgba(74,44,23,.5)'; c.lineWidth = P(w.open ? 0.0085 : 0.006); c.setLineDash([P(0.001), P(0.02)]); c.beginPath(); w.pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), YY(y))); c.stroke(); } c.strokeStyle = RED; c.lineWidth = P(0.0085); c.beginPath(); c.moveTo(X(0), YY(hallLow - 0.12)); c.lineTo(X(0), YY(hallLow + 0.04)); c.stroke(); c.setLineDash([]);
    // names
    for (const r of years) { const parts = r.name.split(' '), s = Math.min(0.105, r.w * 0.23, r.h * 0.26), me = r.id === here, ink = r.open ? INK : '#2f1a0b', cy = r.y + (me ? r.h * 0.24 : 0.035); parts.forEach((t, j) => text(t, r.x, cy + ((parts.length - 1) / 2 - j) * s * 0.8, parts.length > 1 ? s * 0.68 : s, ink, undefined, r.w * 0.84)); if (!me) text(r.open ? 'Open' : 'Closed', r.x, cy - s * (parts.length > 1 ? 1.1 : 0.85), Math.min(0.042, s * 0.46), r.open ? RED : ink, HAND); }
    text('Entrance hall', 0, hall.y + 0.105, 0.066, INK, undefined, 0.7); text('Main door', 0.13, hallLow - 0.065, 0.034, INK, HAND);
    // the two neighbours of the main door
    { const x = -0.3, y = hallLow + 0.075; c.strokeStyle = '#1f6f78'; c.lineWidth = P(0.0045); for (let q = -5; q <= 5; q++) { const a = q * 0.27, ex = x + Math.sin(a) * 0.062, ey = y + Math.cos(a) * 0.062; c.beginPath(); c.moveTo(X(x), YY(y)); c.lineTo(X(ex), YY(ey)); c.stroke(); c.fillStyle = '#1f6f78'; c.beginPath(); c.arc(X(ex), YY(ey), P(0.0068), 0, 7); c.fill(); } c.fillStyle = '#1d3f94'; c.beginPath(); c.ellipse(X(x), YY(y + 0.006), P(0.011), P(0.024), 0, 0, 7); c.fill(); text('Peacock', x, y - 0.038, 0.03, INK, HAND); }
    { const x = 0.3, y = hallLow + 0.1; c.strokeStyle = INK; c.lineWidth = P(0.005); c.strokeRect(X(x - 0.032), YY(y + 0.042), P(0.064), P(0.078)); c.fillStyle = INK; c.beginPath(); c.arc(X(x), YY(y + 0.014), P(0.013), 0, 7); c.fill(); c.beginPath(); c.arc(X(x), YY(y - 0.034), P(0.024), Math.PI, 0); c.fill(); text('The artist', x, y - 0.063, 0.03, INK, HAND); }
    // compass
    { const x = -0.665, y = -0.36, R = 0.12; c.strokeStyle = INK; c.lineWidth = P(0.0028); for (const r of [R * 0.62, R * 0.7]) { c.beginPath(); c.arc(X(x), YY(y), P(r), 0, 7); c.stroke(); } for (let q = 0; q < 8; q++) { const a = (q * Math.PI) / 4, L = q % 2 ? R * 0.58 : R, d = R * 0.16; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(x), YY(y)); c.lineTo(X(x + Math.sin(a) * L), YY(y + Math.cos(a) * L)); c.lineTo(X(x + Math.sin(a + s * 0.785) * d), YY(y + Math.cos(a + s * 0.785) * d)); c.closePath(); c.fillStyle = s > 0 ? (q ? INK : RED) : '#f0dcb0'; c.fill(); c.stroke(); } } text('N', x, y + R + 0.035, 0.05); }
    // key
    { const x = 0.565, y = -0.24; text('Key', x + 0.1, y, 0.046); const row = (i: number, t: string, f: (cx: number, cy: number) => void) => { const cy = y - 0.062 - i * 0.058; f(x + 0.005, cy); c.textAlign = 'left'; c.font = `italic 600 ${Math.round(P(0.034))}px Georgia, serif`; c.fillStyle = INK; c.fillText(t, X(x + 0.048), YY(cy)); };
      row(0, 'Open', (cx, cy) => { c.fillStyle = '#ffe9b4'; c.fillRect(X(cx - 0.024), YY(cy + 0.016), P(0.048), P(0.032)); c.strokeStyle = INK; c.lineWidth = P(0.003); c.strokeRect(X(cx - 0.024), YY(cy + 0.016), P(0.048), P(0.032)); }); row(1, 'Closed', (cx, cy) => { c.fillStyle = '#a07c4a'; c.fillRect(X(cx - 0.024), YY(cy + 0.016), P(0.048), P(0.032)); c.strokeStyle = INK; c.lineWidth = P(0.003); c.strokeRect(X(cx - 0.024), YY(cy + 0.016), P(0.048), P(0.032)); c.beginPath(); for (const q of [-0.012, 0.004, 0.02]) { c.moveTo(X(cx + q - 0.012), YY(cy - 0.014)); c.lineTo(X(cx + q), YY(cy + 0.014)); } c.stroke(); }); row(2, 'Way', (cx, cy) => { c.fillStyle = RED; for (const q of [-0.02, 0, 0.02]) { c.beginPath(); c.arc(X(cx + q), YY(cy), P(0.005), 0, 7); c.fill(); } }); }
    { const r = here ? years.find((q) => q.id === here) : hall; if (r) text('You are here', r.x, r === hall ? r.y - 0.12 : r.y - r.h * 0.36, 0.042, RED, 'italic 700 {}px Georgia, serif', r.w * 0.8); }
  };
  k.add(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: k.pic(paint(W * px, H * px, draw)), toneMapped: false }), 0, Y, paper);

  // walls, doors, pillars and little gold frames that really stand up
  const wall: THREE.BufferGeometry[] = [], gold: THREE.BufferGeometry[] = [], cap: THREE.BufferGeometry[] = [], box = (to: THREE.BufferGeometry[], x: number, y: number, w: number, h: number, d: number, rz = 0, z = 0) => to.push(new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z + d / 2));
  const run = (x1: number, x2: number, y: number) => { if (x2 - x1 > 0.004) { box(wall, (x1 + x2) / 2, y, x2 - x1, T, TALL); box(cap, (x1 + x2) / 2, y, x2 - x1 + 0.006, T + 0.006, 0.006, 0, TALL); } }, side = (x: number, y1: number, y2: number) => { box(wall, x, (y1 + y2) / 2, T, y2 - y1, TALL); box(cap, x, (y1 + y2) / 2, T + 0.006, y2 - y1 + 0.006, 0.006, 0, TALL); };
  const door = (x: number, y: number, w: number, open: boolean, dir = 1) => { for (const s of [-1, 1]) { gold.push(new THREE.CylinderGeometry(0.0125, 0.0125, TALL + 0.022, 14).rotateX(Math.PI / 2).translate(x + s * (w / 2 + 0.004), y, (TALL + 0.022) / 2)); if (open) box(gold, x + s * (w / 2 - 0.012), y + dir * w * 0.22, 0.007, w * 0.44, TALL * 0.82, s * dir * 0.3); } if (!open) box(gold, x, y, w, 0.012, TALL * 0.82); };
  const room = (r: Room, up: number[], down: number[], dw: number) => { const l = r.x - r.w / 2, t = r.y + r.h / 2, b = r.y - r.h / 2; side(l, b - T / 2, t + T / 2); side(l + r.w, b - T / 2, t + T / 2); for (const [y, cuts] of [[t, up], [b, down]] as const) { let x = l; for (const q of cuts) { run(x, q - dw / 2, y); x = q + dw / 2; } run(x, l + r.w, y); } };
  for (const r of years) { const dw = Math.min(0.13, r.w * 0.34); room(r, [], [r.x], dw); door(r.x, r.y - r.h / 2, dw, r.open); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) box(gold, r.x + s * (r.w / 2 - T / 2 - 0.004), r.y + (q - 1) * r.h * 0.26, 0.008, r.h * 0.15, 0.03, 0, 0.012); }
  room(hall, gates, [0], gw); door(0, hallLow, gw, true); gates.forEach((x, i) => door(x, hallTop, gw, ways.some((w) => w.open && w.pts[0][0] === x) || (gates.length === 1 && !i)));
  for (const s of [-1, 1]) for (let q = 0; q < 5; q++) { box(gold, s * (hall.w / 2 - T / 2 - 0.004), hall.y + (q - 2) * 0.1, 0.008, 0.062, 0.03, 0, 0.012); if (q < 4) gold.push(new THREE.CylinderGeometry(0.0095, 0.0125, TALL * 0.9, 12).rotateX(Math.PI / 2).translate(s * 0.4, hall.y + (q - 1.5) * 0.115, TALL * 0.45)); }
  const sand = new THREE.MeshStandardMaterial({ color: 0x9c4f30, roughness: 0.8, envMap: k.env, envMapIntensity: 0.5, emissive: 0x4a1c0c, emissiveIntensity: 0.7 }), rim = new THREE.MeshStandardMaterial({ color: 0xc87a4c, roughness: 0.7, envMap: k.env, envMapIntensity: 0.6, emissive: 0x7a3a1c, emissiveIntensity: 0.75 });
  k.add(join(wall), sand, 0, Y, paper); k.add(join(cap), rim, 0, Y, paper); k.add(join(gold), new THREE.MeshStandardMaterial({ color: 0xd9a548, metalness: 0.75, roughness: 0.32, envMap: k.env, envMapIntensity: 1.3, emissive: 0x7a4e12, emissiveIntensity: 0.8 }), 0, Y, paper);
  // the pin
  { const r = (here && years.find((q) => q.id === here)) || hall, x = r.x, y = r === hall ? r.y - 0.07 : r.y - r.h * 0.27, red = new THREE.MeshStandardMaterial({ color: 0xd22a1c, roughness: 0.22, envMap: k.env, envMapIntensity: 1.4, emissive: 0x7a0c06, emissiveIntensity: 0.9 }), tip = V(x, y, 0), top = V(x + 0.012, y + 0.098, 0.075), dir = top.clone().sub(tip).normalize(), body = new THREE.ConeGeometry(0.024, 0.095, 20).rotateX(Math.PI).translate(0, 0.0475, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir)).translate(tip.x, tip.y, tip.z);
    k.add(join([body, new THREE.SphereGeometry(0.034, 24, 18).translate(top.x, top.y, top.z)]), red, 0, Y, paper); k.add(new THREE.SphereGeometry(0.014, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), top.x, Y + top.y, paper + top.z + 0.026); const sh = soft(k, 0.13, 0.07, 0.6); sh.position.set(x + 0.03, Y + y - 0.012, paper + 0.002); k.put(sh); }
  // walnut and brass frame
  const frame = (w: number, h: number, t: number, d: number, m: THREE.Material, z: number) => { const e = Math.min(0.012, t * 0.3), s = new THREE.Shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => new THREE.Vector2(x, y))); s.holes.push(new THREE.Path([[-w / 2 + t, -h / 2 + t], [-w / 2 + t, h / 2 - t], [w / 2 - t, h / 2 - t], [w / 2 - t, -h / 2 + t]].map(([x, y]) => new THREE.Vector2(x, y)))); k.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 3 }), m, 0, Y, z0 + z); };
  frame(W + 0.13, H + 0.13, 0.075, 0.05, k.walnut, 0.01); frame(W + 0.02, H + 0.02, 0.016, 0.055, k.brass, 0.012);
  for (const r of here ? [...years.filter((q) => q.open && q.id !== here), hall] : years.filter((q) => q.open)) k.add(new THREE.PlaneGeometry(r.w, r.h), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), r.x, Y + r.y, paper + 0.13).userData.to = r.id;
  return { y: Y, w: W + 0.1, h: H + 0.1 };
}
