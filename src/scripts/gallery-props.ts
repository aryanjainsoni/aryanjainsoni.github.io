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

// ---------- a cusped Rajasthani arch as a list of points ----------
const arch = (w: number, h: number, lobes = 0, amp = 0) => { const s = h * 0.64, p: THREE.Vector2[] = [new THREE.Vector2(w / 2, 0)], n = 72; for (let i = 0; i <= n; i++) { const t = i / n, a = t * Math.PI / 2, tip = Math.pow(t, 7) * w * 0.05, bite = lobes ? amp * (1 - Math.abs(Math.sin(t * Math.PI * lobes))) * (t < 0.99 ? 1 : 0) : 0; p.push(new THREE.Vector2(Math.cos(a) * (w / 2) - Math.cos(a) * bite, s + Math.sin(a) * (h - s - w * 0.05) + tip - Math.sin(a) * bite)); } return [...p, ...p.slice(0, -1).reverse().map((q) => new THREE.Vector2(-q.x, q.y))]; };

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

// ---------- plan of the halls: a palace at night, three layers deep. Every year is a pavilion; open halls have their lamps on ----------
export function plan(k: Kit, list: Gate[], here: string): View {
  const W = 1.76, H = 1.86, Y = 2.12, px = k.small ? 560 : 760, z0 = -k.depth, cols = Math.min(4, list.length), rows = Math.ceil(list.length / cols), X = (x: number) => (x + W / 2) * px, YY = (y: number) => (H / 2 - y) * px, P = (n: number) => n * px;
  const layer = (z: number, draw: (c: CanvasRenderingContext2D) => void, clear = true) => k.add(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: k.pic(paint(W * px, H * px, draw)), transparent: clear, toneMapped: false }), 0, Y, z0 + z);
  const stone = (c: CanvasRenderingContext2D, y0: number, y1: number, near = 0) => { const g = c.createLinearGradient(0, YY(y1), 0, YY(y0)); g.addColorStop(0, near ? '#e0a669' : '#b77d52'); g.addColorStop(1, near ? '#9a5534' : '#6f3b2c'); return g; };
  const lineOf = (c: CanvasRenderingContext2D, w = 0.004, col = '#f3cf8a') => { c.lineWidth = P(w); c.strokeStyle = col; };
  const door = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => { const p = arch(w, h, 3, w * 0.045); c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(x + q.x), YY(y + q.y))); c.closePath(); };
  const dome = (c: CanvasRenderingContext2D, x: number, y: number, w: number, fill: CanvasGradient | string, flag = false) => { const r = w / 2, h = w * 0.62; c.beginPath(); c.moveTo(X(x - r * 0.86), YY(y)); c.bezierCurveTo(X(x - r * 1.2), YY(y + h * 0.5), X(x - r * 0.42), YY(y + h * 0.82), X(x), YY(y + h)); c.bezierCurveTo(X(x + r * 0.42), YY(y + h * 0.82), X(x + r * 1.2), YY(y + h * 0.5), X(x + r * 0.86), YY(y)); c.closePath(); c.fillStyle = fill; c.fill(); lineOf(c, 0.0035); c.stroke();
    c.save(); c.clip(); lineOf(c, 0.002, 'rgba(255,224,160,.4)'); for (const q of [-0.55, -0.2, 0.2, 0.55]) { c.beginPath(); c.moveTo(X(x + q * r * 1.5), YY(y)); c.quadraticCurveTo(X(x + q * r * 1.7), YY(y + h * 0.5), X(x), YY(y + h)); c.stroke(); } c.restore();
    lineOf(c, 0.006); c.beginPath(); c.moveTo(X(x), YY(y + h)); c.lineTo(X(x), YY(y + h + 0.055)); c.stroke(); c.fillStyle = '#ffe3a6'; for (const [o, s] of [[0.012, 0.011], [0.034, 0.008]]) { c.beginPath(); c.arc(X(x), YY(y + h + o), P(s), 0, 7); c.fill(); } if (flag) { c.fillStyle = '#d6392b'; c.beginPath(); c.moveTo(X(x), YY(y + h + 0.075)); c.lineTo(X(x + 0.085), YY(y + h + 0.052)); c.lineTo(X(x), YY(y + h + 0.028)); c.fill(); lineOf(c, 0.005); c.beginPath(); c.moveTo(X(x), YY(y + h)); c.lineTo(X(x), YY(y + h + 0.078)); c.stroke(); } };
  const words = (c: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, max: number, col: string, font = '700 {}px Cinzel, Georgia, serif') => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font.replace('{}', String(Math.round(P(size)))); c.fillStyle = col; c.fillText(t, X(x), YY(y), P(max)); };
  const glowIn = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, on: boolean) => { door(c, x, y, w, h); if (on) { const g = c.createRadialGradient(X(x), YY(y + h * 0.42), 0, X(x), YY(y + h * 0.45), P(h * 0.75)); g.addColorStop(0, '#fff3cf'); g.addColorStop(0.5, '#ffcb74'); g.addColorStop(1, '#d9762c'); c.shadowColor = 'rgba(255,170,80,.9)'; c.shadowBlur = P(0.05); c.fillStyle = g; c.fill(); c.shadowBlur = 0; } else { c.fillStyle = '#22151a'; c.fill(); c.save(); c.clip(); lineOf(c, 0.0022, 'rgba(230,180,110,.28)'); for (let q = -1; q < 1.6; q += 0.035) { c.beginPath(); c.moveTo(X(x - w / 2 + q * w), YY(y)); c.lineTo(X(x - w / 2 + q * w + h), YY(y + h)); c.moveTo(X(x + w / 2 - q * w), YY(y)); c.lineTo(X(x + w / 2 - q * w - h), YY(y + h)); c.stroke(); } c.restore(); } door(c, x, y, w, h); lineOf(c, 0.006); c.stroke(); };
  const lift = (c: CanvasRenderingContext2D) => { c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = P(0.03); c.shadowOffsetY = P(0.012); }, flat = (c: CanvasRenderingContext2D) => { c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetY = 0; };
  // sky
  layer(0.03, (c) => { const g = c.createLinearGradient(0, 0, 0, H * px); g.addColorStop(0, '#071a30'); g.addColorStop(0.55, '#17405a'); g.addColorStop(1, '#8a4a3c'); c.fillStyle = g; c.fillRect(0, 0, W * px, H * px); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,232,186,${0.25 + rnd(i + 5) * 0.7})`; c.beginPath(); c.arc(rnd(i) * W * px, rnd(i + 200) * H * px * 0.5, P(0.0015 + rnd(i + 9) * 0.003), 0, 7); c.fill(); }
    const m = c.createRadialGradient(X(0.62), YY(0.72), P(0.04), X(0.62), YY(0.72), P(0.3)); m.addColorStop(0, 'rgba(255,236,190,.55)'); m.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = m; c.fillRect(0, 0, W * px, H * px); c.fillStyle = '#ffefc9'; c.beginPath(); c.arc(X(0.62), YY(0.72), P(0.062), 0, 7); c.fill();
    c.fillStyle = 'rgba(28,30,52,.75)'; c.beginPath(); c.moveTo(0, YY(-0.05)); for (let i = 0; i <= 40; i++) c.lineTo((i / 40) * W * px, YY(0.06 + 0.1 * Math.sin(i * 0.5) + 0.05 * Math.sin(i * 1.27))); c.lineTo(W * px, H * px); c.lineTo(0, H * px); c.fill(); }, false);
  // years: one pavilion each, oldest first
  const top = 0.6, base = -0.3, tier = (top - base) / rows, bw = Math.min(0.46, 1.62 / cols), spots: { id: string; x: number; y: number; w: number; h: number }[] = [];
  layer(0.055, (c) => { for (let r = 0; r < rows; r++) { const row = list.slice(r * cols, (r + 1) * cols), y = top - tier * (r + 1), bodyH = tier - bw * 0.62 * 0.8 - 0.09, wide = row.length * bw + 0.06; lift(c); c.fillStyle = stone(c, y, y + bodyH); c.fillRect(X(-wide / 2), YY(y + bodyH), P(wide), P(bodyH)); flat(c); lineOf(c); c.strokeRect(X(-wide / 2), YY(y + bodyH), P(wide), P(bodyH));
      c.fillStyle = '#d99c5c'; c.fillRect(X(-wide / 2 - 0.02), YY(y + bodyH + 0.028), P(wide + 0.04), P(0.028)); lineOf(c, 0.002, '#6b3a22'); for (let q = -wide / 2; q < wide / 2; q += 0.028) { c.beginPath(); c.arc(X(q + 0.014), YY(y + bodyH), P(0.011), 0, Math.PI); c.stroke(); }
      row.forEach((h, i) => { const x = (i - (row.length - 1) / 2) * bw, me = h.id === here, dw = bw * 0.78, dh = bodyH * 0.88, g = c.createLinearGradient(X(x - bw / 2), 0, X(x + bw / 2), 0); g.addColorStop(0, '#8a5130'); g.addColorStop(0.35, h.open ? '#f0bd74' : '#b98558'); g.addColorStop(1, '#7a4229'); dome(c, x, y + bodyH + 0.03, bw * 0.8, g, me); glowIn(c, x, y, dw, dh, h.open);
        const ink = h.open ? '#3a1506' : '#f1cf93', parts = h.plate.split(' '), s = Math.min(0.095, dw * 0.27, dh * 0.24); if (parts.length > 1) parts.forEach((t, j) => words(c, t, x, y + dh * 0.5 - j * s * 0.72, s * 0.66, dw * 0.86, ink)); else words(c, h.plate, x, y + dh * 0.46, s, dw * 0.86, ink);
        words(c, me ? 'You are here' : h.open ? 'Open' : 'Closed', x, y + dh * (parts.length > 1 ? 0.18 : 0.23), 0.03, dw * 0.86, me ? '#a81c12' : ink, '600 {}px Inter, sans-serif'); if (h.open && !me) spots.push({ id: h.id, x, y: y + dh / 2, w: dw, h: dh }); }); } });
  // the entrance hall in front, with side wings, towers and steps
  layer(0.085, (c) => { const y = -0.81, wh = 0.36; lift(c); c.fillStyle = stone(c, y, y + wh, 1); c.fillRect(X(-0.8), YY(y + wh), P(1.6), P(wh)); flat(c); lineOf(c); c.strokeRect(X(-0.8), YY(y + wh), P(1.6), P(wh)); c.fillStyle = '#f0bc78'; c.fillRect(X(-0.82), YY(y + wh + 0.03), P(1.64), P(0.03));
    for (const s of [-1, 1]) { for (let q = 0; q < 3; q++) glowIn(c, s * (0.39 + q * 0.125), y + 0.06, 0.09, 0.21, true); const tx = s * 0.78; lift(c); c.fillStyle = stone(c, y, y + 0.46, 1); c.fillRect(X(tx - 0.06), YY(y + 0.47), P(0.12), P(0.47)); flat(c); lineOf(c); c.strokeRect(X(tx - 0.06), YY(y + 0.47), P(0.12), P(0.47)); dome(c, tx, y + 0.475, 0.13, '#e2a35e'); glowIn(c, tx, y + 0.28, 0.06, 0.13, true); }
    lift(c); c.fillStyle = stone(c, y, y + 0.56, 1); c.fillRect(X(-0.31), YY(y + 0.5), P(0.62), P(0.5)); flat(c); lineOf(c, 0.006); c.strokeRect(X(-0.31), YY(y + 0.5), P(0.62), P(0.5)); glowIn(c, 0, y, 0.52, 0.45, true); words(c, 'Entrance hall', 0, y + 0.215, 0.058, 0.45, '#3a1506'); words(c, here ? 'Open' : 'You are here', 0, y + 0.135, 0.032, 0.42, here ? '#3a1506' : '#a81c12', '600 {}px Inter, sans-serif');
    for (let q = 0; q < 4; q++) { c.fillStyle = ['#d79a60', '#b9794a', '#985b38', '#75402a'][q]; c.fillRect(X(-0.32 - q * 0.05), YY(y - q * 0.026), P(0.64 + q * 0.1), P(0.027)); } if (here) spots.push({ id: '', x: 0, y: y + 0.23, w: 0.6, h: 0.5 }); });
  // brass shadow-box frame with corner flowers
  const frame = (w: number, h: number, t: number, d: number, m: THREE.Material, z: number) => { const e = Math.min(0.012, t * 0.3), s = new THREE.Shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => new THREE.Vector2(x, y))); s.holes.push(new THREE.Path([[-w / 2 + t, -h / 2 + t], [-w / 2 + t, h / 2 - t], [w / 2 - t, h / 2 - t], [w / 2 - t, -h / 2 + t]].map(([x, y]) => new THREE.Vector2(x, y)))); k.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 3 }), m, 0, Y, z0 + z); };
  frame(W + 0.15, H + 0.15, 0.085, 0.09, k.walnut, 0.01); frame(W + 0.03, H + 0.03, 0.03, 0.1, k.brass, 0.012); frame(W + 0.17, H + 0.17, 0.022, 0.07, k.brass, 0.01);
  { const f: THREE.BufferGeometry[] = []; for (const x of [-1, 1]) for (const y of [-1, 1]) { for (let q = 0; q < 8; q++) f.push(new THREE.SphereGeometry(1, 10, 8).scale(0.011, 0.024, 0.008).translate(0, 0.022, 0).rotateZ((q * Math.PI) / 4).translate((x * (W + 0.085)) / 2, (y * (H + 0.085)) / 2, 0.118)); f.push(new THREE.SphereGeometry(0.012, 12, 8).translate((x * (W + 0.085)) / 2, (y * (H + 0.085)) / 2, 0.122)); } k.add(join(f), k.brass, 0, Y, z0); }
  for (const s of spots) k.add(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), s.x, Y + s.y, z0 + 0.12).userData.to = s.id;
  return { y: Y, w: W + 0.1, h: H + 0.1 };
}
