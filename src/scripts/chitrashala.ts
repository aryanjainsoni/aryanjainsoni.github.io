// CHITRASHALA — the walkable 3D museum (Three.js). Loaded only on /chitrashala/.
// Light is painted once into small canvas "light maps" (no real spotlights), repeated parts are instanced,
// and the shiny floor is a mirrored copy of the hall seen through a slightly transparent floor (laptops only).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FRONT, type Art, type Hall } from '../data/gallery';
import { peacock, plan, portrait, type Kit } from './gallery-props';
import { person, type Guest, type Person, type Who } from './gallery-people';

const IMG = '/images/gallery/';
const B = 3.2, H = 5.32, D = 0.55, HW = B * 1.5; // bay width, height, niche depth, half width of the hall
const OPEN_L = 0.0965, OPEN_R = 0.9035; // sides of the arch opening (0..1 of a bay)
// top of the opening, left to right (from tools/gallery-textures.mjs)
const TOP: [number, number][] = [[0.0997,0.5185],[0.1047,0.4925],[0.1196,0.4805],[0.1346,0.4685],[0.1395,0.4125],[0.1495,0.402],[0.1645,0.3945],[0.1694,0.3745],[0.1794,0.3585],[0.1944,0.349],[0.2093,0.344],[0.2342,0.341],[0.2392,0.326],[0.2492,0.3155],[0.2641,0.3075],[0.2841,0.302],[0.304,0.3005],[0.3239,0.3025],[0.3289,0.2945],[0.3389,0.286],[0.3538,0.279],[0.3737,0.2745],[0.3887,0.2735],[0.4086,0.275],[0.4236,0.2785],[0.4286,0.275],[0.4385,0.268],[0.4585,0.262],[0.4784,0.2575],[0.4934,0.2505],[0.4983,0.2455],[0.5083,0.2525],[0.5233,0.2585],[0.5432,0.2625],[0.5581,0.267],[0.5681,0.273],[0.5731,0.2785],[0.588,0.275],[0.608,0.2735],[0.6229,0.274],[0.6429,0.2785],[0.6578,0.2845],[0.6678,0.292],[0.6728,0.2995],[0.6777,0.302],[0.6977,0.3005],[0.7176,0.3025],[0.7375,0.309],[0.7525,0.3175],[0.7625,0.332],[0.7674,0.341],[0.7874,0.3435],[0.8073,0.3505],[0.8223,0.361],[0.8272,0.368],[0.8322,0.394],[0.8472,0.4],[0.8571,0.408],[0.8621,0.42],[0.8671,0.469],[0.8821,0.482],[0.892,0.4925],[0.897,0.518]];

type Spot = { art: Art; pos: THREE.Vector3; normal: THREE.Vector3; w: number; h: number };
export type Museum = { enter(): void; leave(): void; view(i: number): void; close(): void; tour(on?: boolean): void; stick(x: number, y: number): void; choose(w: Who | 'none'): void; eyes(on: boolean): void; where(): { x: number; z: number; mode: string }; go(id: string): void; destroy(): void };
type Hooks = { progress(p: number): void; ready(): void; inside(): void; label(i: number | null): void; touring(on: boolean): void; entering(): void; outside(): void; chose(w: Who): void; near(g: { id: string; text: string } | null): void; hall(id: string): void };

const canvas = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const el = document.createElement('canvas'); el.width = w; el.height = h; draw(el.getContext('2d')!); return el; };
const glow = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, col: string, a: number) => {
  c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.45, `rgba(${col},${a * 0.45})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
};

export async function museum(host: HTMLElement, room: Hall, hooks: Hooks, opt: { calm: boolean; who: Who | 'none'; start?: string }): Promise<Museum> { // start: 'in' = already inside; a gate's id = just came back through that gate
  const arts = room.arts, gates = room.gates, front0 = !room.id, hang = front0 ? arts.length : arts.filter((a) => !a.at).length; // front0: this is the entrance hall
  const small = matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const crisp = Math.min(devicePixelRatio || 1, 2); let ratio = Math.min(crisp, small ? 1.5 : 1.75), still4 = false; const least = small ? 1 : Math.min(crisp, 1.25); // still4: standing in front of a drawing → every pixel of the screen, whatever the walking quality is
  renderer.setPixelRatio(ratio); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
  host.append(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x070504); scene.fog = new THREE.Fog(0x070504, 10, 38);
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 60);

  // ---------- textures ----------
  const mgr = new THREE.LoadingManager(); const tl = new THREE.TextureLoader(mgr);
  mgr.onProgress = (_u, n, t) => hooks.progress(n / t);
  const loaded = new Promise<void>((res) => { mgr.onLoad = () => res(); });
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = (u: string, rep = false) => { const t = tl.load(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const tArch = tex(IMG + 'arch.webp'), tDoor = tex(IMG + 'door.webp'), tFloor = tex(IMG + 'floor.webp', true), tWall = tex(IMG + 'wall.webp', true), tCeil = tex(IMG + 'ceiling.webp');
  const lm = (el: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(el); t.channel = 1; t.colorSpace = THREE.SRGBColorSpace; return t; };
  const pic = (el: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };

  // reflections on gold and brass: a tiny dark room with a few warm lamps
  { const env = new THREE.Scene(); env.background = new THREE.Color(0x0a0706);
    const lamp = (x: number, y: number, z: number, w: number, h: number, k: number, col = 0xffc98c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) })); m.position.set(x, y, z); env.add(m); };
    lamp(0, 5, 0, 2.4, 0.2, 9); lamp(-5, 2, 2, 0.6, 2, 5); lamp(5, 2, -2, 0.6, 2, 5); lamp(0, 1.5, 6, 3, 0.5, 2.5, 0xffe6c4); lamp(0, -3, 0, 8, 0.1, 0.25, 0x7a3d1c);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.03).texture; scene.environmentIntensity = 0.55; pm.dispose(); }

  // ---------- layout: every bay = a place + a direction ----------
  const easels = Math.min(2, arts.length), back = 3, sides = front0 ? 6 + Math.ceil(Math.max(0, gates.length - 3) / 2) : Math.max(4, Math.ceil((hang - easels - back) / 2)), L = sides * B;
  type Bay = { m: THREE.Matrix4; depth: number; niche: boolean; hall: boolean; side: boolean };
  const bays: Bay[] = [];
  const bay = (x: number, z: number, ry: number, o: Partial<Bay> = {}) => bays.push({ m: new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), depth: D, niche: true, hall: true, side: false, ...o });
  for (let i = 0; i < sides; i++) { const z = -(i + 0.5) * B; bay(-HW, z, Math.PI / 2, { side: true }); bay(HW, z, -Math.PI / 2, { side: true }); }
  for (const [i, x] of [0, -B, B].entries()) bay(x, -L, 0, front0 && gates[i] ? { niche: false } : {});
  // year gates: the far wall first (centre, left, right), then the side bays nearest to it
  const gateBays = gates.map((_, i) => (i < 3 ? sides * 2 + i : 12 + i - 3)); gateBays.forEach((b) => (bays[b].niche = false));
  const hung = bays.length; // paintings go here, in this order: left, right, left … then the far wall
  const T = 1.3; // thickness of the entrance wall
  bay(0, 0, Math.PI, { niche: false, depth: T / 2 }); bay(-B, 0, Math.PI); bay(B, 0, Math.PI);
  bay(0, T, 0, { niche: false, hall: false, depth: T / 2 }); for (const x of [-2, -1, 1, 2]) bay(x * B, T, 0, { hall: false });

  const still = new THREE.Group(); scene.add(still); // everything that never moves (copied for the floor reflection)
  const M = new THREE.Matrix4();
  const inst = (g: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[]) => { const m = new THREE.InstancedMesh(g, mat, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; still.add(m); return m; };
  const local = (b: Bay, x: number, y: number, z: number) => new THREE.Matrix4().multiplyMatrices(b.m, M.makeTranslation(x, y, z));
  const uv1 = (g: THREE.BufferGeometry) => { g.setAttribute('uv1', g.getAttribute('uv').clone()); return g; };

  const walnutWall = new THREE.MeshStandardMaterial({ color: 0x3b2116, roughness: 0.55, metalness: 0.05, emissive: 0x160904, emissiveIntensity: 0.6 });
  // ---------- stone arches: the flat photo is pushed into relief (round pillars, cornice that sticks out) ----------
  { const g = uv1(new THREE.PlaneGeometry(B, H, small ? 48 : 80, small ? 40 : 64)); g.translate(0, H / 2, 0); const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / B + 0.5, v = 1 - p.getY(i) / H; let z = 0;
      const e = Math.min(u, 1 - u) / 0.075; if (v > 0.48 && e < 1) z = Math.sqrt(1 - e * e) * 0.2; // half pillar at each edge
      if (v < 0.115) z = 0.1 + (0.115 - v) * 2.2; p.setZ(i, z); }
    g.computeVertexNormals();
    const light = lm(canvas(128, 213, (c) => { c.fillStyle = '#7a6a5c'; c.fillRect(0, 0, 128, 213); glow(c, 64, 78, 74, 64, '255,232,204', 0.8); glow(c, 0, 150, 40, 70, '255,170,95', 0.5); glow(c, 128, 150, 40, 70, '255,170,95', 0.5); const s = c.createLinearGradient(0, 0, 0, 213); s.addColorStop(0, 'rgba(0,0,0,.6)'); s.addColorStop(0.22, 'rgba(0,0,0,.08)'); s.addColorStop(0.8, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = s; c.fillRect(0, 0, 128, 213); }));
    const mat = new THREE.MeshStandardMaterial({ map: tArch, color: 0xefe9df, bumpMap: tArch, bumpScale: 2.2, alphaTest: 0.5, roughness: 0.62, metalness: 0.12, lightMap: light, lightMapIntensity: 5.2 });
    inst(g, mat, bays.map((b) => b.m)); }
  // thickness of the stone inside the opening
  { const pts: [number, number][] = [[OPEN_L, 1], [OPEN_L, 0.52], ...TOP, [OPEN_R, 0.52], [OPEN_R, 1]]; const pos: number[] = [], col: number[] = [], idx: number[] = [];
    pts.forEach(([u, v], i) => { const x = (u - 0.5) * B, y = (1 - v) * H, f = v > 0.97 ? 0.55 : 1, a = (0.75 + (i % 2) * 0.2) * f, z = 0.26 * f;
      pos.push(x, y, 0, x, y, -1); col.push(a, a * 0.96, a * 0.9, z, z * 0.9, z * 0.82); if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a, a - 1, a + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({ color: 0x6b4034, vertexColors: true, side: THREE.DoubleSide });
    inst(g, mat, bays.map((b) => b.m.clone().scale(new THREE.Vector3(1, 1, b.depth)))); }
  // plaster wall behind each arch, with its own pool of light and a gold motif
  { const g = uv1(new THREE.PlaneGeometry(B, H)); g.translate(0, H / 2, -D);
    const light = lm(canvas(192, 320, (c) => { c.fillStyle = '#4a443e'; c.fillRect(0, 0, 192, 320); glow(c, 96, 130, 110, 160, '255,232,200', 1); glow(c, 96, 80, 66, 70, '255,238,212', 0.9); glow(c, 160, 208, 46, 60, '255,150,70', 0.75);
      // AMBIENT OCCLUSION: where the side walls and the floor meet this wall, less light gets in → a soft dark band
      const ao = (x0: number, x1: number, y0: number, y1: number, a: number) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 192, 320); };
      const xl = 192 * OPEN_L, xr = 192 * OPEN_R; ao(xl, xl + 26, 0, 0, 0.62); ao(xr, xr - 26, 0, 0, 0.62); ao(0, 0, 320, 288, 0.55);
      // the diya's bracket blocks a little of its own glow just below it
      c.save(); c.translate(163, 236); c.scale(1, 1.6); const sh = c.createRadialGradient(0, 0, 0, 0, 0, 9); sh.addColorStop(0, 'rgba(20,8,0,.55)'); sh.addColorStop(1, 'rgba(20,8,0,0)'); c.fillStyle = sh; c.fillRect(-12, -12, 24, 24); c.restore(); }));
    const wall = canvas(512, 852, (c) => { c.fillStyle = '#3b4241'; c.fillRect(0, 0, 512, 852); }); const t = pic(wall);
    mgr.itemStart('wall'); const im = new Image(); im.onload = () => { const c = wall.getContext('2d')!; c.drawImage(im, 0, 0, 1024, 1024, 0, 0, 852, 852); c.fillStyle = 'rgba(20,26,34,.28)'; c.fillRect(0, 0, 512, 852);
      c.translate(256, 262); c.fillStyle = 'rgba(205,160,82,.72)'; for (let k = 0; k < 8; k++) { c.save(); c.rotate((k * Math.PI) / 4); const n = k % 4 === 0 ? 62 : k % 2 ? 24 : 38; c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(8, -n * 0.45, 0, -n); c.quadraticCurveTo(-8, -n * 0.45, 0, -6); c.fill(); c.beginPath(); c.arc(0, -n - 7, 2.6, 0, 7); c.fill(); if (k % 2 === 0) for (const q of [-1, 1]) { c.beginPath(); c.arc(q * 8, -n * 0.72, 6, q > 0 ? 0.4 : 1.2, q > 0 ? 2 : 2.7); c.lineWidth = 2; c.strokeStyle = 'rgba(205,160,82,.72)'; c.stroke(); } c.restore(); }
      c.setTransform(1, 0, 0, 1, 0, 0); t.needsUpdate = true; mgr.itemEnd('wall'); }; im.onerror = () => mgr.itemEnd('wall'); im.src = IMG + 'wall.webp';
    inst(g, new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: small ? 0.8 : 1.6, roughness: 0.95, lightMap: light, lightMapIntensity: 10 }), bays.filter((b) => b.niche).map((b) => b.m)); }

  // ---------- beside the gate: a royal elephant carved in stone on each side, facing the door; a tree of life beyond it ----------
  { const W = 2.62;
    const light = lm(canvas(96, 176, (c) => { c.fillStyle = '#3a332c'; c.fillRect(0, 0, 96, 176); glow(c, 48, 84, 60, 92, '255,228,190', 0.95); glow(c, 52, 118, 40, 46, '255,214,165', 0.6); const e = c.createLinearGradient(0, 176, 0, 150); e.addColorStop(0, 'rgba(0,0,0,.5)'); e.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = e; c.fillRect(0, 0, 96, 176); }));
    for (const [name, ratio, at, deep] of [['gate-elephant', 1290 / 704, B, 0.15], ['gate-tree', 1296 / 736, 2 * B, 0.09]] as const) { const h = tl.load(IMG + name + '-h.webp'), HT = W * ratio;
      const stone = new THREE.MeshStandardMaterial({ map: tex(IMG + name + '.webp'), bumpMap: h, bumpScale: small ? 3 : 5, displacementMap: h, displacementScale: deep, roughness: 0.82, metalness: 0.04, lightMap: light, lightMapIntensity: 3.6 });
      for (const s of [-1, 1]) { const g = uv1(new THREE.PlaneGeometry(W, HT, small ? 44 : 72, small ? 80 : 130)); g.translate(0, HT / 2 + 0.02, 0); if (s > 0) for (const k of ['uv', 'uv1']) { const u = g.getAttribute(k); for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); }
      const m = new THREE.Mesh(g, stone); m.position.set(s * at, 0, T - D + 0.01); still.add(m); } } }

  // ---------- real moulding in every niche: walnut skirting where wall meets floor ----------
  { const niches = bays.filter((b) => b.niche), IN = (OPEN_R - OPEN_L) * B, X = IN / 2;
    // (no wall panel: it sat behind the painting and its plaque and poked out past the frame)
    // skirting board: back wall + both side walls of the niche, with a small top lip
    const sk: THREE.BufferGeometry[] = [], SH = 0.16, ST = 0.035;
    const board = (w: number, x: number, z: number, ry: number) => { for (const [h, t, y] of [[SH, ST, SH / 2], [0.025, ST + 0.012, SH]]) { const g = new THREE.BoxGeometry(w, h, t); g.translate(0, y, 0); g.rotateY(ry); g.translate(x, 0, z); sk.push(g); } };
    board(IN, 0, -D + ST / 2, 0);
    for (const s of [-1, 1]) board(D, s * (X - ST / 2), -D / 2, Math.PI / 2);
    const skirt = mergeGeometries(sk); if (skirt) inst(skirt, walnutWall, niches.map((b) => b.m)); }

  // ---------- floor ----------
  const zA = T + 12, zB = -L - D - (front0 ? 1.6 : 0), FL = zA - zB, FW = 18;
  const floorLight = lm(canvas(256, 512, (c) => { const X = (x: number) => (x / FW + 0.5) * 256, Z = (z: number) => ((z - zB) / FL) * 512; c.fillStyle = '#17110d'; c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < sides; i++) for (const s of [-1, 1]) glow(c, X(s * 3.7), Z(-(i + 0.5) * B), 34, 22, '255,206,150', 0.7);
    glow(c, 128, Z(-L + 1), 60, 24, '255,206,150', 0.7); glow(c, 128, Z(T + 1.6), 56, 34, '255,196,130', 0.8); }));
  // a real spotlight's pool of light, laid on the floor right under each centre lamp
  { mgr.itemStart('pool'); const im = new Image(); im.onload = () => { const c = (floorLight.image as HTMLCanvasElement).getContext('2d')!, w = (3.4 / FW) * 256, h = (3.4 / FL) * 512; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1;
    for (let k = 0; k < 2; k++) for (let i = 0; i < sides; i++) c.drawImage(im, 128 - w / 2, ((-(i + 0.5) * B - zB) / FL) * 512 - h / 2, w, h); floorLight.needsUpdate = true; mgr.itemEnd('pool'); }; im.onerror = () => mgr.itemEnd('pool'); im.src = IMG + 'lightpool.webp'; }
  const floorMat = new THREE.MeshStandardMaterial({ map: tFloor, roughness: 0.42, metalness: 0.05, lightMap: floorLight, lightMapIntensity: 5, transparent: !small });
  if (!small) floorMat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.5); diffuseColor.a = mix(0.94, 0.58, fr);\n#include <opaque_fragment>'); };
  { const g = uv1(new THREE.PlaneGeometry(FW, FL)); g.rotateX(-Math.PI / 2); g.translate(0, 0, (zA + zB) / 2); const u = g.getAttribute('uv'); for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * FW) / 2.4, (u.getY(i) * FL) / 2.4);
    const l = g.getAttribute('uv1'); for (let i = 0; i < l.count; i++) l.setY(i, l.getY(i)); scene.add(new THREE.Mesh(g, floorMat)); }
  { // white marble inlay: a vine running along both sides
    const t = pic(canvas(128, 256, (c) => { c.strokeStyle = c.fillStyle = 'rgba(232,220,200,.82)'; c.lineWidth = 4; for (const x of [6, 122]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); } c.lineWidth = 5; c.beginPath(); c.moveTo(64, 0); c.bezierCurveTo(112, 42, 112, 86, 64, 128); c.bezierCurveTo(16, 170, 16, 214, 64, 256); c.stroke();
      for (const [x, y] of [[44, 64], [84, 192]]) { for (let k = 0; k < 6; k++) { c.save(); c.translate(x, y); c.rotate((k * Math.PI) / 3); c.beginPath(); c.ellipse(0, -11, 5, 10, 0, 0, 7); c.fill(); c.restore(); } } })); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, Math.round(L / 0.62));
    const g = new THREE.PlaneGeometry(0.31, L); g.rotateX(-Math.PI / 2); for (const s of [-1, 1]) { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, emissive: 0xffe0b8, emissiveMap: t, emissiveIntensity: 0.16, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(s * 3.42, 0.004, -L / 2); m.renderOrder = 2; scene.add(m); } }

  // ---------- wooden ceiling ----------
  const lenses: THREE.Vector3[] = []; // where each spotlight's glass is (for its small glare)
  { const wood = new THREE.MeshStandardMaterial({ map: tFloor, color: 0x8a6650, roughness: 0.7, emissive: 0x3a2014, emissiveIntensity: 1 });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 + 2, L + 2).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1b100b, roughness: 1, emissive: 0x0c0604 })); top.position.set(0, H + 0.28, -L / 2); still.add(top);
    const beam = new THREE.BoxGeometry(1, 1, 1); const list: THREE.Matrix4[] = [];
    for (let i = 0; i <= sides; i++) list.push(new THREE.Matrix4().compose(new THREE.Vector3(0, H + 0.08, -i * B), new THREE.Quaternion(), new THREE.Vector3(HW * 2, 0.36, 0.3)));
    for (const x of [-HW, -B / 2, B / 2, HW]) list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, H + 0.1, -L / 2), new THREE.Quaternion(), new THREE.Vector3(0.3, 0.32, L)));
    inst(beam, wood, list);
    // carved panel in every coffer, lit by its own lamp and darker where the beams shade it
    const cells: [number, number][] = []; for (let i = 0; i < sides; i++) for (const x of [-B, 0, B]) cells.push([x, -(i + 0.5) * B]);
    const pg = uv1(new THREE.PlaneGeometry(B - 0.28, B - 0.28)); pg.rotateX(Math.PI / 2);
    const pl = lm(canvas(128, 128, (c) => { c.fillStyle = '#241a13'; c.fillRect(0, 0, 128, 128); glow(c, 64, 64, 58, 58, '255,206,150', 0.75); const e = c.createRadialGradient(64, 64, 40, 64, 64, 90); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,.75)'); c.fillStyle = e; c.fillRect(0, 0, 128, 128); }));
    inst(pg, new THREE.MeshStandardMaterial({ map: tCeil, bumpMap: small ? null : tCeil, bumpScale: 2, roughness: 0.6, metalness: 0.08, lightMap: pl, lightMapIntensity: 7 }), cells.map(([x, z]) => new THREE.Matrix4().makeTranslation(x, H + 0.2, z)));
    // brass and black spotlights: ceiling plate, stem and yoke stay upright; the can turns to what it lights
    const metal = new THREE.MeshStandardMaterial({ color: 0xc08f45, metalness: 1, roughness: 0.32, emissive: 0x2a1804, emissiveIntensity: 0.6 });
    const black = new THREE.MeshStandardMaterial({ color: 0x1a1614, metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide });
    const PY = H - 0.04, join = (l: THREE.BufferGeometry[]) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)))!;
    const cyl = (r1: number, r2: number, y1: number, y2: number, open = false, n = 28) => new THREE.CylinderGeometry(r1, r2, y1 - y2, n, 1, open).translate(0, (y1 + y2) / 2, 0);
    const at = cells.map(([x, z]) => new THREE.Vector3(x, PY, z)), dirs = cells.map(([x]) => new THREE.Vector3(Math.sign(x) * 0.62, -1, 0).normalize());
    // upright: ceiling plate, knurled collar, stem, the swivel joint and its knob
    inst(join([cyl(0.1, 0.104, 0.24, 0.205), cyl(0.03, 0.03, 0.205, 0.17, false, 14), cyl(0.017, 0.017, 0.17, 0.01, false, 14), cyl(0.024, 0.024, 0.06, 0.03, false, 16),
      new THREE.CylinderGeometry(0.032, 0.032, 0.05, 20).rotateX(Math.PI / 2), new THREE.CylinderGeometry(0.024, 0.024, 0.032, 12).rotateX(Math.PI / 2).translate(0, 0, 0.044)]), metal, at.map((v) => new THREE.Matrix4().makeTranslation(v.x, v.y, v.z)));
    const turned = at.map((v, i) => new THREE.Matrix4().compose(v, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dirs[i]), new THREE.Vector3(1, 1, 1)));
    // turned: black back, aged brass sleeve, black hood with a ribbed anti-glare baffle inside
    const ribs = new THREE.LatheGeometry(Array.from({ length: 15 }, (_, k) => new THREE.Vector2(0.05 + (k / 14) * 0.028 + (k % 2 ? 0 : 0.005), -0.25 - (k / 14) * 0.1)), 32);
    inst(join([cyl(0.086, 0.088, -0.065, -0.14), cyl(0.084, 0.084, -0.28, -0.352, true), ribs]), black, turned);
    inst(join([cyl(0.02, 0.024, -0.01, -0.07, false, 14), cyl(0.093, 0.093, -0.138, -0.29), new THREE.TorusGeometry(0.081, 0.004, 8, 32).rotateX(Math.PI / 2).translate(0, -0.352, 0)]), metal, turned);
    // the glass sits deep inside the can: hot centre, warm edge
    const glass = pic(canvas(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#ffe9c8'); g.addColorStop(0.8, '#e09a50'); g.addColorStop(1, '#5a2c10'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }));
    inst(new THREE.CircleGeometry(0.054, 24).rotateX(Math.PI / 2).translate(0, -0.292, 0), new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color(0xffffff).multiplyScalar(2.2) }), turned);
    at.forEach((v, i) => lenses.push(v.clone().addScaledVector(dirs[i], 0.36)));
    // light in the air: no hard edge. The beam melts away at its sides (seen edge-on) and along its length
    const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
      vertexShader: 'varying float vy; varying vec3 vn; varying vec3 vp; void main(){ vy=uv.y; mat4 m=modelViewMatrix*instanceMatrix; vec4 p=m*vec4(position,1.); vn=mat3(m)*normal; vp=p.xyz; gl_Position=projectionMatrix*p; }',
      fragmentShader: 'varying float vy; varying vec3 vn; varying vec3 vp; void main(){ float e=abs(dot(normalize(vn),normalize(vp))); float a=pow(e,2.)*(pow(vy,2.2)*.17+vy*.05)*smoothstep(0.,.25,vy)*smoothstep(.3,1.6,-vp.z); gl_FragColor=vec4(vec3(1.,.8,.55)*a,1.); }' });
    const shaft = (len: number, r: number, list: THREE.Matrix4[]) => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, r, len, 40, 1, true).translate(0, -len / 2 - 0.35, 0), beamMat, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; m.renderOrder = 3; scene.add(m); };
    shaft(H - 0.42, 1.2, turned.filter((_, i) => i % 3 === 1)); if (!small) shaft(2.5, 0.6, turned.filter((_, i) => i % 3 !== 1)); }

  // ---------- brass, ropes, diyas ----------
  const brass = new THREE.MeshStandardMaterial({ color: 0xc08f45, metalness: 1, roughness: 0.3, emissive: 0x2a1804, emissiveIntensity: 0.7 });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x3a2016, roughness: 0.5, emissive: 0x1a0b05, emissiveIntensity: 0.7 });
  const lathe = (p: number[][], n = 16) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
  { const RX = HW - 0.95, posts: THREE.Matrix4[] = [], ropes: THREE.Matrix4[] = [];
    for (const s of [-1, 1]) for (let i = 0; i <= (gates.length > 3 ? 6 : sides); i++) { const z = -0.5 - (i * (L - 1.6)) / sides; posts.push(new THREE.Matrix4().makeTranslation(s * RX, 0, z)); if (i < (gates.length > 3 ? 6 : sides)) ropes.push(new THREE.Matrix4().makeTranslation(s * RX, 0, z)); }
    inst(lathe([[0, 0], [0.15, 0], [0.15, 0.02], [0.05, 0.05], [0.022, 0.09], [0.02, 0.86], [0.04, 0.88], [0.02, 0.91], [0.045, 0.95], [0.03, 0.99], [0, 1]]), brass, posts);
    const span = (L - 1.6) / sides, curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => new THREE.Vector3(0, 0.86 - 0.26 * (1 - Math.pow(k / 4 - 1, 2)), -span * (k / 8))));
    inst(new THREE.TubeGeometry(curve, 20, 0.022, 7), new THREE.MeshStandardMaterial({ color: 0x8c1420, roughness: 0.75, emissive: 0x3a040a, emissiveIntensity: 0.9 }), ropes); }
  // a brass kalash with lotus buds at each elephant's feet, on the door side
  { const at = [-1, 1].map((s) => new THREE.Matrix4().makeTranslation(s * (B - 0.97), 0, T - D + 0.3));
    inst(lathe([[0, 0], [0.1, 0], [0.11, 0.02], [0.06, 0.05], [0.13, 0.11], [0.175, 0.19], [0.165, 0.27], [0.1, 0.34], [0.07, 0.37], [0.075, 0.4], [0.13, 0.43], [0.125, 0.44], [0.06, 0.41], [0, 0.4]], 32), brass, at);
    const stems: THREE.BufferGeometry[] = [], buds: THREE.BufferGeometry[] = [];
    for (const [x, y, z] of [[0, 0.8, 0], [-0.13, 0.7, 0.04], [0.12, 0.72, 0.03], [-0.05, 0.66, 0.1], [0.07, 0.62, 0.1]]) { stems.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.38, 0), new THREE.Vector3(x * 0.4, (0.38 + y) / 2, z * 0.4), new THREE.Vector3(x, y, z)]), 8, 0.006, 6));
      for (const [n, r, t] of [[5, 0.018, 0.22], [7, 0.032, 0.6]]) for (let k = 0; k < n; k++) buds.push(new THREE.SphereGeometry(1, 8, 6).scale(0.02, 0.05, 0.009).translate(0, 0.045, 0).rotateX(t).translate(0, 0, r * 0.4).rotateY((k / n) * Math.PI * 2 + t).translate(x, y, z)); }
    inst(mergeGeometries(stems)!, new THREE.MeshStandardMaterial({ color: 0x3f5a35, roughness: 0.7, emissive: 0x0c1408 }), at); inst(mergeGeometries(buds)!, new THREE.MeshStandardMaterial({ color: 0xe58fa0, roughness: 0.6, emissive: 0x3a1219 }), at); }
  const flames: THREE.Vector3[] = [];
  { const lit = bays.filter((b) => b.niche && b.hall), at = lit.map((b) => local(b, 1.12, 1.5, -D + 0.16));
    inst(lathe([[0, -0.16], [0.03, -0.13], [0.1, -0.02], [0.12, 0], [0, 0]], 12), new THREE.MeshStandardMaterial({ color: 0x8a4a2e, roughness: 0.72, emissive: 0x2a0f06 }) /* terracotta cup: lit by the room, not glowing */, at);
    inst(lathe([[0, 0.005], [0.035, 0.005], [0.075, 0.04], [0.068, 0.042], [0.03, 0.02], [0, 0.018]], 14), brass, at);
    { const arm = new THREE.CatmullRomCurve3([[0, -0.21, -0.155], [0, -0.235, -0.09], [0, -0.2, -0.03], [0, -0.155, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const parts = [new THREE.TubeGeometry(arm, 16, 0.011, 8), (() => { const g = new THREE.CylinderGeometry(0.055, 0.06, 0.014, 24); g.rotateX(Math.PI / 2); g.translate(0, -0.21, -0.153); return g; })(),
        (() => { const g = new THREE.SphereGeometry(0.016, 12, 8); g.translate(0, -0.21, -0.142); return g; })(), (() => { const g = new THREE.TorusGeometry(0.03, 0.008, 8, 20); g.rotateX(Math.PI / 2); g.translate(0, -0.155, 0); return g; })()];
      const g = mergeGeometries(parts.map((p) => p.index ? p.toNonIndexed() : p)); if (g) inst(g, brass, at); }
    at.forEach((m) => flames.push(new THREE.Vector3(0, 0.085, 0).applyMatrix4(m))); for (const s of [-1, 1]) flames.push(new THREE.Vector3(s * 1.95, 1.62, T + 0.5)); }
  { const g = lathe([[0, 0], [0.13, 0], [0.13, 0.03], [0.04, 0.07], [0.03, 0.5], [0.055, 0.55], [0.03, 0.6], [0.03, 1.38], [0.06, 1.42], [0.15, 1.52], [0.14, 1.53], [0.05, 1.48], [0, 1.48]]); inst(g, brass, [-1, 1].map((s) => new THREE.Matrix4().makeTranslation(s * 1.95, 0, T + 0.5))); }
  const time = { value: 0 };
  const points = (list: THREE.Vector3[], size: (i: number) => number, frag: string, vert = '') => { const g = new THREE.BufferGeometry().setFromPoints(list); g.setAttribute('s', new THREE.Float32BufferAttribute(list.map((_, i) => size(i)), 1)); g.setAttribute('k', new THREE.Float32BufferAttribute(list.map((_, i) => (i * 1.7) % 6.28), 1));
    const px = { value: 600 }; const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: time, px }, vertexShader: `attribute float s; attribute float k; varying float vk; uniform float t; uniform float px; void main(){ vk=k; vec3 p=position; ${vert} vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=s*px/max(.2,-v.z); }`, fragmentShader: `varying float vk; uniform float t; void main(){ vec2 q=gl_PointCoord*2.-1.; ${frag} }` })); m.frustumCulled = false; m.onBeforeRender = () => { px.value = (renderer.domElement.height / 2) * cam.projectionMatrix.elements[5]; }; scene.add(m); return m; };
  points(flames, () => 0.62, `float fl=.82+.12*sin(t*9.+vk*3.)+.06*sin(t*23.+vk); float r=length(q); vec3 c=vec3(1.,.5,.18)*pow(max(0.,1.-r),2.4)*.6*fl; vec2 f=vec2(q.x*9.+sin(t*7.+vk)*.35*(-q.y+.1),(q.y+.02)*4.2); float b=smoothstep(1.,.1,length(vec2(f.x*(1.25-f.y*.55),f.y))); c+=vec3(1.,.82,.45)*b*1.5; gl_FragColor=vec4(c,1.);`);
  points(lenses, () => 0.5, 'float r=length(q); gl_FragColor=vec4(vec3(1.,.78,.5)*(pow(max(0.,1.-r),3.)*.55),1.);');
  if (!opt.calm) points(Array.from({ length: small ? 120 : 320 }, () => new THREE.Vector3((Math.random() - 0.5) * 8, Math.random() * 4.6 + 0.2, -Math.random() * L)), (i) => 0.012 + (i % 5) * 0.004, 'float r=length(q); gl_FragColor=vec4(vec3(1.,.85,.62)*smoothstep(1.,0.,r)*.4*(.5+.5*sin(t*.7+vk*4.)),1.);', 'p.x+=sin(t*.13+k*3.)*.3; p.y+=sin(t*.17+k*5.)*.25;');

  // ---------- paintings: slim black frame, brass line, off-white mat ----------
  const spots: Spot[] = [], pick: THREE.Object3D[] = [];
  const black = new THREE.MeshStandardMaterial({ color: 0x0d0b0a, roughness: 0.42, metalness: 0.1, emissive: 0x060504 });
  // the off-white mount: soft shadow from the frame around its edge and a bevelled cut around the picture
  const mounts = new Map<string, THREE.Material>();
  const mount = (W: number, H: number, w: number, h: number, big: boolean) => { const id = [W, H, w, h].map((x) => x.toFixed(3)).join(); let m = mounts.get(id); if (m) return m; const k = (big ? 1400 : 640) / H, cw = Math.round(W * k), ch = Math.round(H * k);
    m = new THREE.MeshBasicMaterial({ toneMapped: false, color: big ? 0xffffff : 0xb9b4aa, map: pic(canvas(cw, ch, (c) => { c.fillStyle = '#ddd5c5'; c.fillRect(0, 0, cw, ch);
      const edge = (x0: number, y0: number, x1: number, y1: number, a: number) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(38,24,10,${a})`); g.addColorStop(1, 'rgba(38,24,10,0)'); c.fillStyle = g; c.fillRect(0, 0, cw, ch); }, s = 0.045 * k; edge(0, 0, 0, s * 1.5, 0.5); edge(0, 0, s, 0, 0.32); edge(cw, 0, cw - s, 0, 0.32); edge(0, ch, 0, ch - s * 0.7, 0.2);
      const x = (cw - w * k) / 2, y = (ch - h * k) / 2, X = cw - x, Y = ch - y, b = Math.max(2, 0.007 * k), side = (col: string, p: number[]) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < 8; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
      side('#a89d88', [x - b, y - b, X + b, y - b, X, y, x, y]); side('#c4baa6', [x - b, y - b, x, y, x, Y, x - b, Y + b]); side('#f6f1e6', [X + b, y - b, X + b, Y + b, X, Y, X, y]); side('#fffaf0', [x - b, Y + b, x, Y, X, Y, X + b, Y + b]); })) }); mounts.set(id, m); return m; };
  // a drawing: exact colours, and a sharper mip level than the default so lines stay crisp from a distance
  const paint = (t: THREE.Texture) => { const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D( map, vMapUv, -0.75 );'); }; return m; };
  const paints: { m: THREE.MeshBasicMaterial; base: THREE.Texture }[] = [], sharp: number[] = [], big = new THREE.TextureLoader(); let gone = false;
  const detail = (i: number, keep = false) => { const a = arts[i], p = paints[i]; if (!a?.full || !p || p.m.map !== p.base || sharp.includes(i)) return; if (!keep) sharp.push(i); // the full-size picture, when someone steps close; the last three stay in memory
    big.load(a.full, (t) => { if (gone) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; renderer.initTexture(t); p.m.map = t; if (sharp.length > 3) { const o = paints[sharp.shift()!]; if (o.m.map !== o.base) { o.m.map!.dispose(); o.m.map = o.base; } } }, undefined, () => { const n = sharp.indexOf(i); if (n >= 0) sharp.splice(n, 1); }); };
  const shade = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: pic(canvas(128, 128, (c) => { c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 18; c.shadowOffsetX = 200; c.fillRect(-176, 24, 80, 80); })) });
  const ring = (w: number, h: number, t: number, d: number) => { const s = new THREE.Shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => new THREE.Vector2(x, y))), a = w / 2 - t, b = h / 2 - t; s.holes.push(new THREE.Path([[-a, -b], [-a, b], [a, b], [a, -b]].map(([x, y]) => new THREE.Vector2(x, y)))); const e = Math.min(0.006, t * 0.3); return new THREE.ExtrudeGeometry(s, { depth: d - e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2 }); };
  const backing = new THREE.MeshStandardMaterial({ roughness: 0.85, map: pic(canvas(256, 340, (c) => { c.fillStyle = '#6f5232'; c.fillRect(0, 0, 256, 340); for (let k = 0; k < 260; k++) { c.fillStyle = k % 2 ? 'rgba(40,24,10,.10)' : 'rgba(210,170,110,.08)'; c.fillRect(0, Math.random() * 340, 256, 1 + Math.random() * 2); } c.strokeStyle = '#3a2614'; c.lineWidth = 16; c.strokeRect(8, 8, 240, 324); c.fillStyle = '#3a2614'; c.fillRect(0, 162, 256, 16); })) });
  const framed = (art: Art, i: number, boxW: number, boxH: number, m = 0.15) => { // the whole frame fits inside boxW × boxH
    const f = 0.045, k = Math.min((boxW - 2 * (m + f)) / art.w, (boxH - 2 * (m + f)) / art.h), w = art.w * k, h = art.h * k, W = w + 2 * (m + f), Ht = h + 2 * (m + f), g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, mt: THREE.Material, z: number) => { const x = new THREE.Mesh(geo, mt); x.position.z = z; x.userData.art = i; g.add(x); pick.push(x); return x; };
    const t = tex(art.src); add(ring(W, Ht, f - 0.008, 0.06), black, 0); add(ring(W - 2 * (f - 0.008), Ht - 2 * (f - 0.008), 0.009, 0.048), brass, 0); const mw = W - 2 * f, mh = Ht - 2 * f, pm = paint(t); if (art.empty && !art.prop) pm.color.set(0xb9b4aa); paints[i] = { m: pm, base: t }; add(new THREE.PlaneGeometry(mw, mh), mount(mw, mh, w, h, !art.empty), 0.018); add(new THREE.PlaneGeometry(w, h), pm, 0.021);
    return { g, w, h, W, Ht }; };
  const plate = (art: Art) => new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshBasicMaterial({ map: pic(canvas(384, 96, (c) => { const g = c.createLinearGradient(0, 0, 384, 96); g.addColorStop(0, '#8a6229'); g.addColorStop(0.5, '#c79a50'); g.addColorStop(1, '#85602a'); c.fillStyle = g; c.fillRect(0, 0, 384, 96); c.fillStyle = '#23150a'; c.textAlign = 'center'; c.font = '600 34px Cinzel, Georgia, serif'; if (!art.empty) c.fillText(art.title, 192, art.year ? 46 : 60, 350); if (art.year) { c.font = '500 24px Cinzel, Georgia, serif'; c.fillText(art.date ?? art.year, 192, 78, 350); } })) }));
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  // best places first: the two easels, the far wall, then along the sides; the two frames right beside the door come last
  const EASEL = 1000, code = (at: string) => { const n = Number(at.slice(1)); return at[0] === 'D' ? hung + 2 - n : at[0] === 'E' ? EASEL + n : n * 2 + (at[0] === 'R' ? 1 : 0); }; // D0 / D1: left and right of the door, seen from inside
  const places = front0 ? arts.map((a) => code(a.at!)) : [...[...Array.from({ length: easels }, (_, i) => EASEL + i), ...[0, 1, 2].map((i) => sides * 2 + i), ...Array.from({ length: sides * 2 }, (_, i) => (i + 2) % (sides * 2))].slice(0, hang), ...arts.slice(hang).map((a) => code(a.at!))];
  // a brass sign: engraved letters on a thin plate
  const sign = (w: number, h: number, big: string, sub = '') => new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), [brass, brass, brass, brass, new THREE.MeshBasicMaterial({ map: pic(canvas(Math.round(w * 460), Math.round(h * 460), (c) => { const W = w * 460, Q = h * 460, g = c.createLinearGradient(0, 0, W, Q); g.addColorStop(0, '#6f4c1e'); g.addColorStop(0.45, '#b98a43'); g.addColorStop(1, '#6b491d'); c.fillStyle = g; c.fillRect(0, 0, W, Q); c.strokeStyle = 'rgba(35,20,8,.75)'; c.lineWidth = 3; c.strokeRect(9, 9, W - 18, Q - 18); c.textAlign = 'center'; c.textBaseline = 'middle'; const say = (t: string, y: number, px: number) => { c.font = `700 ${px}px Cinzel, Georgia, serif`; c.fillStyle = 'rgba(255,226,165,.45)'; c.fillText(t, W / 2, y + 2, W - 44); c.fillStyle = '#23150a'; c.fillText(t, W / 2, y, W - 44); }; if (sub) { say(big, Q * 0.36, Q * 0.42); say(sub, Q * 0.76, Q * 0.2); } else say(big, Q * 0.53, Q * 0.44); })) }), brass]);
  // things that are not frames: the next drawing under a cloth, and a desk
  const prop = (art: Art, i: number, g: THREE.Group) => { const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.userData.art = i; g.add(o); pick.push(o); return o; };
    if (art.prop === 'cloth') { for (const x of [-0.42, 0.42]) add(new THREE.BoxGeometry(0.05, 1.1, 0.04), walnut, x, 0.52, -0.24, -0.05, x > 0 ? 0.1 : -0.1);
      const N = 260, K = 30, pos: number[] = [], idx: number[] = []; // velvet: rounded box at the top, folds that open towards the hem
      for (let k = 0; k <= K; k++) { const t = k / K, top = Math.min(1, t / 0.12), d = Math.max(0, (t - 0.12) / 0.88), y = 2.62 + Math.sin(top * Math.PI / 2) * -0.05 - d * 1.75; for (let n = 0; n < N; n++) { const q = (n / N) * Math.PI * 2, c = Math.cos(q), v = Math.sin(q), sq = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), 0.42), w = (sq(c) - sq(v) * 0.3) * 1.15, f = Math.pow(d, 0.7) * (0.02 * Math.sin(w * 17 + d * 1.6) + 0.012 * Math.sin(w * 31 + 2 - d)) + 0.012 * d * Math.sin(w * 6 + 1); pos.push(sq(c) * (0.58 * top + d * 0.06 + f), y + (k === K ? 0.035 * Math.sin(q * 5) : 0), -0.24 + sq(v) * (0.09 * top + d * 0.05 + f)); if (k) { const a = (k - 1) * N + n, b = (k - 1) * N + ((n + 1) % N); idx.push(a, b, a + N, b, b + N, a + N); } } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      add(geo, new THREE.MeshPhysicalMaterial({ color: 0x4a0a14, roughness: 0.92, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xc2503c), emissive: 0x1a0205, emissiveIntensity: 1, side: THREE.DoubleSide })); return { y: 1.75, w: 1.3, h: 1.9 }; }
    const kit: Kit = { add: (geo, m, x, y, z, rx, rz) => add(geo, m as THREE.Material, x, y, z, rx, rz), put: (o) => { g.add(o); }, sign, pic, tex: (u, c) => (c ? tex(u) : tl.load(u)), env: scene.environment, brass, walnut, small, depth: D };
    if (art.prop === 'artist') return portrait(kit, tex(art.src), art.plate!);
    if (art.prop === 'peacock') return peacock(kit);
    if (art.prop === 'map') return plan(kit, [...room.map].sort((p, q) => (Number(p.id) || 0) - (Number(q.id) || 0)), room.id);
    if (art.prop === 'steps') { ['Pencil', 'Outline', 'Colour', 'Finished'].forEach((t, k) => { const x = k % 2 ? 0.45 : -0.45, y = k < 2 ? 2.68 : 1.6, src = FRONT.steps[k], m = src ? new THREE.MeshBasicMaterial({ map: tex(src), toneMapped: false }) : new THREE.MeshBasicMaterial({ color: 0xc4bfb4, map: pic(canvas(360, 440, (c) => { c.fillStyle = '#e9e1d0'; c.fillRect(0, 0, 360, 440); c.textAlign = 'center'; c.fillStyle = '#b08c52'; c.font = '600 150px Fraunces, Georgia, serif'; c.fillText(String(k + 1), 180, 235); c.fillStyle = '#8a6c3d'; c.font = '30px Georgia, serif'; c.fillText('Photo coming soon', 180, 330); })) });
        const r = add(ring(0.8, 0.96, 0.035, 0.05), black, x, y, -D + 0.012); add(new THREE.PlaneGeometry(0.74, 0.9), m, x, y, -D + 0.03); r.castShadow = false; const p = sign(0.44, 0.09, `${k + 1}. ${t}`); p.position.set(x, y - 0.54, -D + 0.03); p.userData.art = i; pick.push(p); g.add(p); }); return { y: 2.1, w: 1.8, h: 2.2 }; }
    add(new THREE.BoxGeometry(1.7, 0.06, 0.5), walnut, 0, 0.8, -0.27); add(new THREE.BoxGeometry(1.6, 0.14, 0.44), walnut, 0, 0.7, -0.28); add(new THREE.SphereGeometry(0.02, 12, 8), brass, 0, 0.7, -0.04); const leg = lathe([[0.03, 0], [0.045, 0.05], [0.026, 0.12], [0.045, 0.45], [0.03, 0.5], [0.045, 0.64]], 12); for (const x of [-0.74, 0.74]) for (const z of [-0.1, -0.45]) add(leg, walnut, x, 0, z);
    const paper = new THREE.MeshBasicMaterial({ color: 0xcfc5b2 }); for (const [x, r] of [[-0.12, 0.1], [0.08, -0.12], [0, 0.02]]) { const o = add(new THREE.PlaneGeometry(0.42, 0.3).rotateX(-Math.PI / 2), paper, x, 0.834 + x * 0.01, -0.22); o.rotation.y = r; }
    add(lathe([[0, 0], [0.05, 0], [0.055, 0.13], [0.05, 0.13], [0.045, 0.01]], 20), brass, 0.52, 0.83, -0.3); ['#b5342b', '#2f5d8a', '#d6a02c', '#3d6b45', '#1d1a18'].forEach((c, k) => add(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.15 }), 0.52 + Math.cos(k * 1.3) * 0.022, 0.96, -0.3 + Math.sin(k * 1.3) * 0.022, Math.sin(k * 1.3) * 0.16, -Math.cos(k * 1.3) * 0.16));
    add(lathe([[0, 0], [0.09, 0], [0.09, 0.015], [0.015, 0.03], [0.012, 0.42], [0, 0.42]], 20), brass, -0.58, 0.83, -0.33); add(lathe([[0.05, 0.15], [0.15, 0]], 28), new THREE.MeshBasicMaterial({ color: 0xffcf8a, side: THREE.DoubleSide }), -0.58, 1.2, -0.33); return { y: 1.15, w: 1.8, h: 1.2 }; };
  arts.forEach((art, i) => { const g = new THREE.Group(), at = places[i]; if (at == null) return;
    if (art.sign) { const sg = sign(1.5, 0.24, art.sign); sg.position.copy(V(0, 3.42, -D + 0.03).applyMatrix4(bays[at].m)); sg.quaternion.setFromRotationMatrix(bays[at].m); still.add(sg); }
    if (art.prop) { const o = prop(art, i, g), b = bays[at]; g.applyMatrix4(b.m); still.add(g); spots.push({ art, pos: V(0, o.y, -0.2).applyMatrix4(b.m), normal: V(0, 0, 1).transformDirection(b.m), w: o.w, h: o.h }); return; }
    if (at < EASEL) { const b = bays[at]; const f = framed(art, i, 1.78, 2.05); f.g.position.set(0, 2.12, -D + 0.01); const sh = new THREE.Mesh(new THREE.PlaneGeometry((f.W * 128) / 80, (f.Ht * 128) / 80), shade); sh.position.set(0, 2.12 - 0.05, -D + 0.006); g.add(sh); const p = plate(art); p.position.set(0, 2.12 - f.Ht / 2 - 0.15, -D + 0.012); g.add(f.g, p); g.applyMatrix4(b.m); still.add(g);
      spots.push({ art, pos: V(0, 2.12, -D).applyMatrix4(b.m), normal: V(0, 0, 1).transformDirection(b.m), w: f.W, h: f.Ht });
    } else { const s = at > EASEL ? 1 : -1, f = framed(art, i, 1.08, 1.42, 0.085), tilt = new THREE.Group(); tilt.position.set(0, 0.92, 0.1); tilt.rotation.x = -0.16; f.g.position.set(0, f.Ht / 2 + 0.02, 0.03); tilt.add(f.g);
      { const b = new THREE.Mesh(new THREE.BoxGeometry(f.W - 0.02, f.Ht - 0.02, 0.022), backing); b.position.z = 0.003; b.userData.art = i; f.g.add(b); pick.push(b); } // a solid back: you can walk around an easel, and the picture planes are only visible from the front
      const stick = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), walnut); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); };
      stick(0.05, 2.3, 0.04, -0.3, 1.12, -0.06, -0.16, -0.13); stick(0.05, 2.3, 0.04, 0.3, 1.12, -0.06, -0.16, 0.13); stick(0.05, 2.1, 0.04, 0, 1, -0.46, 0.28); stick(0.06, 2.35, 0.03, 0, 1.18, -0.09, -0.16); stick(0.95, 0.06, 0.12, 0, 0.9, 0.12); stick(0.8, 0.05, 0.04, 0, 0.5, 0.14);
      g.add(tilt); g.position.set(s * 2.35, 0, -B * 1.95); g.rotation.y = -s * 0.5; still.add(g); g.updateMatrixWorld(true); const n = V(0, 0.16, 1).normalize().transformDirection(g.matrixWorld); spots.push({ art, pos: f.g.getWorldPosition(V()), normal: n, w: f.W, h: f.Ht }); } });

  // glass case with an open sketchbook
  const caseZ = -L * 0.55, caseX = -2.1; // to one side, so the way to the gates is clear
  { const g = new THREE.Group(); g.position.set(caseX, 0, caseZ); const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    add(new THREE.BoxGeometry(1.5, 0.14, 0.85), walnut, 0, 0.82, 0); add(new THREE.BoxGeometry(1.54, 0.025, 0.89), brass, 0, 0.9, 0); const leg = lathe([[0.03, 0], [0.045, 0.05], [0.028, 0.12], [0.05, 0.5], [0.035, 0.56], [0.055, 0.62], [0.05, 0.76]], 12); for (const x of [-0.65, 0.65]) for (const z of [-0.33, 0.33]) add(leg, walnut, x, 0, z);
    for (const x of [-0.73, 0.73]) for (const z of [-0.4, 0.4]) add(new THREE.BoxGeometry(0.02, 0.42, 0.02), brass, x, 1.12, z); for (const z of [-0.4, 0.4]) add(new THREE.BoxGeometry(1.48, 0.02, 0.02), brass, 0, 1.33, z); for (const x of [-0.73, 0.73]) add(new THREE.BoxGeometry(0.02, 0.02, 0.8), brass, x, 1.33, 0);
    const page = pic(canvas(256, 340, (c) => { c.fillStyle = '#efe7d6'; c.fillRect(0, 0, 256, 340); c.strokeStyle = '#4a4038'; c.lineWidth = 2; for (let k = 0; k < 9; k++) { c.beginPath(); c.arc(128, 170, 14 + k * 11, k * 0.5, k * 0.5 + 4.4); c.stroke(); } }));
    for (const s of [-1, 1]) { const p = new THREE.PlaneGeometry(0.42, 0.56, 10, 1).rotateX(-Math.PI / 2); const a = p.getAttribute('position'); for (let i = 0; i < a.count; i++) { const u = (a.getX(i) * s) / 0.42 + 0.5; a.setY(i, Math.sin(u * Math.PI * 0.9) * 0.05 + 0.01); } add(p, new THREE.MeshBasicMaterial({ map: page, color: 0xcfc5b2, side: THREE.DoubleSide }), s * 0.21, 0.93, 0); }
    still.add(g); const glass = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.42, 0.8), new THREE.MeshStandardMaterial({ color: 0xbfd4d0, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.6, depthWrite: false })); glass.position.set(caseX, 1.12, caseZ); glass.renderOrder = 3; scene.add(glass); }

  // ---------- the golden door + the name above it ----------
  const leaves: { o: THREE.Object3D; s: number; ry: number; gate?: number }[] = [], ajar: number[] = gates.map((g) => (g.open ? 0.3 : 0)), ajarT = [...ajar];
  { const DW = 1.31, DH = 4.04, gold = new THREE.MeshStandardMaterial({ map: tDoor, bumpMap: tDoor, bumpScale: 3.5, metalness: 0.72, roughness: 0.36, emissive: 0xffc878, emissiveMap: tDoor, emissiveIntensity: 0.16 });
    const leaf = (s: number) => { const g = new THREE.BoxGeometry(DW, DH, 0.09), u = g.getAttribute('uv'); for (let i = 16; i < 24; i++) { const x = u.getX(i), front = i < 20; u.setX(i, s < 0 ? (front ? 0.5 * x : 0.5 - 0.5 * x) : front ? 0.5 + 0.5 * x : 1 - 0.5 * x); } const edge = new THREE.MeshStandardMaterial({ color: 0x3d2a12, metalness: 0.6, roughness: 0.5 }); const m = new THREE.Mesh(g, [edge, edge, edge, edge, gold, gold]); m.position.set((-s * DW) / 2, DH / 2, 0); const h = new THREE.Group(); h.position.set(s * DW, 0, T / 2); h.add(m); if (!front0) { m.userData.gate = -1; pick.push(m); } leaves.push({ o: h, s, ry: 0 }); return h; };
    for (const s of [-1, 1]) { scene.add(leaf(s)); }
    gateBays.forEach((bi, i) => { const b = bays[bi], e = b.m.elements, ry = Math.atan2(e[8], e[10]), g = new THREE.Group(), info = gates[i];
      for (const s of [-1, 1]) { const h = leaf(s), l = leaves[leaves.length - 1]; h.position.set(s * DW, 0, -0.3).applyMatrix4(b.m); h.rotation.y = l.ry = ry; l.gate = i; h.children[0].userData.gate = i; pick.push(h.children[0]); scene.add(h); }
      // a short lit passage behind the door
      const warm = pic(canvas(128, 200, (c) => { c.fillStyle = '#3a1f0e'; c.fillRect(0, 0, 128, 200); glow(c, 64, 96, 74, 120, '255,214,150', 1); glow(c, 64, 80, 40, 60, '255,240,210', 0.9); }));
      const back = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 4.3), new THREE.MeshBasicMaterial({ map: warm })); back.position.set(0, 2.15, -1.95); g.add(back);
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 4.3), new THREE.MeshBasicMaterial({ color: 0x5a3418 })); w.position.set(s * 1.35, 2.15, -1.1); w.rotation.y = (-s * Math.PI) / 2; g.add(w); }
      const p = sign(1.62, 0.5, info.plate, info.sub); p.position.set(0, 4.36, 0.06); p.userData.gate = i; pick.push(p); g.add(p);
      if (!info.open) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.17, 0.06), brass); o.position.set(0, 1.32, -0.2); const k = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.016, 10, 24, Math.PI), brass); k.position.set(0, 1.405, -0.2); const q = new THREE.Mesh(new THREE.CircleGeometry(0.02, 16), black); q.position.set(0, 1.32, -0.169); g.add(o, k, q); }
      g.applyMatrix4(b.m); still.add(g); });
    if (!front0) { const p = sign(1.62, 0.5, room.title); p.position.set(0, 4.36, -L + 0.06); still.add(p); }
    await Promise.race([document.fonts.load("400 120px 'Tiro Devanagari Hindi'", 'चित्रशाला'), new Promise((r) => setTimeout(r, 2500))]);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: pic(canvas(1024, 313, (c) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "400 170px 'Tiro Devanagari Hindi', 'Noto Serif Devanagari', serif"; c.shadowColor = 'rgba(255,170,80,.9)'; c.shadowBlur = 46; const g = c.createLinearGradient(0, 70, 0, 240); g.addColorStop(0, '#ffe9b8'); g.addColorStop(0.5, '#e3b163'); g.addColorStop(1, '#a8752f'); c.fillStyle = g; c.fillText('चित्रशाला', 512, 160); c.shadowBlur = 16; c.fillText('चित्रशाला', 512, 160); })) })); board.position.set(0, H + 0.52, T + 0.3); scene.add(board); }

  // ---------- lights that move with the visitor (they bring the carving to life) ----------
  const follow = new THREE.PointLight(0xffcf98, 9, 8, 1.6); scene.add(follow);
  const front = new THREE.SpotLight(0xffc98a, 130, 16, 0.55, 0.9, 1.8); front.position.set(0, 5, T + 6); front.target.position.set(0, 2.1, T); scene.add(front, front.target);
  scene.add(new THREE.HemisphereLight(0xffe0bd, 0x2a1508, 0.22));

  // ---------- mirrored copy for the polished floor ----------
  const mirror = new THREE.Group(); const twin: THREE.Object3D[] = [];
  if (!small) { mirror.add(still.clone(true)); leaves.forEach((l) => { const c = l.o.clone(true); twin.push(c); mirror.add(c); }); mirror.scale.y = -1; scene.add(mirror); }

  // ring on the floor under the pointer
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd79a, transparent: true, opacity: 0, depthWrite: false })); mark.position.y = 0.012; mark.renderOrder = 4; scene.add(mark);

  // ---------- people: both stand at the door, the chosen one walks in with you ----------
  const folk: Partial<Record<Who, Person>> = {}; let who = opt.who, eyesOnly = false, lead: Person | null = null, third = 0; const at = new THREE.Vector3();
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.47, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd48a, transparent: true, opacity: 0.9, depthWrite: false })); halo.position.y = 0.014; halo.renderOrder = 4; halo.visible = false; scene.add(halo);
  const DOORWAY: Record<Who, number> = { m1: -1.42, f1: 1.42 };
  const meet = async (id: Who) => { const p = await person(id, scene.environment); folk[id] = p; p.root.position.set(DOORWAY[id], 0, T + 0.7); p.face = p.root.rotation.y = -Math.sign(DOORWAY[id]) * 0.22; p.alpha = 0; p.show = mode === 'out'; scene.add(p.root); p.twins.forEach((t) => { mirror.add(t); }); if (mode !== 'out' && who === id) { lead = p; p.face = p.root.rotation.y = yaw + Math.PI; } };
  // other visitors: they look at the drawings (and the sketchbook), step aside when you come close, and stroll on now and then
  type Post = { x: number; z: number; fx: number; fz: number }; type Extra = { p: Person<Guest>; post: number; goal: { x: number; z: number }; aside: boolean; wait: number }; const crowd: Extra[] = [];
  const GUESTS: Guest[] = small ? ['f2', 'm3'] : ['f2', 'm3', 'm2', 'f3'];
  const onWay = (x: number, z: number) => Math.abs(x) > 3.5 || z > -1 || z < -L + 1.3 || blocks.some((b) => Math.hypot((x - b.x) / (b.rx + 0.1), (z - b.z) / (b.rz + 0.1)) < 1);
  const posts: Post[] = []; { const real = spots.filter((s) => !s.art.empty), lane = (s: Spot, side: number) => { const d = Math.abs(s.pos.x) > HW || s.pos.z < -L ? 2.05 : 1.5, n = Math.hypot(s.normal.x, s.normal.z), nx = s.normal.x / n, nz = s.normal.z / n; return { x: s.pos.x + nx * d + nz * side, z: s.pos.z + nz * d - nx * side, fx: s.pos.x, fz: s.pos.z }; };
    for (const side of [0.9, -0.9]) { real.forEach((s) => posts.push(lane(s, s.pos.x > 0 ? side : -side))); if (side > 0) posts.push({ x: caseX - 0.45, z: caseZ - 1.15, fx: caseX, fz: caseZ }, { x: caseX + 0.5, z: caseZ + 1.15, fx: caseX, fz: caseZ }); } }
  const free = (a: { x: number; z: number }, b: { x: number; z: number }) => { for (let k = 0; k <= 1; k += 0.05) if (onWay(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k)) return false; return true; };
  const turnTo = (p: Post, r: { x: number; z: number }) => Math.atan2(p.fx - r.x, p.fz - r.z);
  const invite = async (id: Guest, i: number) => { const p = await person(id, scene.environment), q = posts[i]; if (!q) return; p.root.position.set(q.x, 0, q.z); p.face = p.root.rotation.y = turnTo(q, q); p.alpha = 0; scene.add(p.root); p.twins.forEach((t) => mirror.add(t)); crowd.push({ p, post: i, goal: q, aside: false, wait: 14 + Math.random() * 25 }); };
  const guests = (dt: number) => { for (const g of crowd) { const r = g.p.root.position, home = posts[g.post], dx = pos.x - r.x, dz = pos.z - r.z, near = Math.hypot(dx, dz), walking = mode === 'walk';
      if (walking && near < 1.25 && !g.aside) { const q = turnTo(home, home), best = [-1.6, 1.6].map((k) => ({ x: r.x + Math.cos(q) * k, z: r.z - Math.sin(q) * k })).filter((c) => free(r, c)).sort((a, b) => Math.hypot(pos.x - b.x, pos.z - b.z) - Math.hypot(pos.x - a.x, pos.z - a.z))[0]; if (best) { g.aside = true; g.goal = best; } }
      else if (g.aside && Math.hypot(pos.x - home.x, pos.z - home.z) > 2.8) { g.aside = false; g.goal = home; }
      if ((g.wait -= dt) < 0 && !g.aside && mode !== 'view') { g.wait = 20 + Math.random() * 25; const open = posts.map((_, i) => i).filter((i) => !crowd.some((o) => o.post === i) && Math.hypot(pos.x - posts[i].x, pos.z - posts[i].z) > 2.5 && free(r, posts[i])); if (open.length) { g.post = open[Math.floor(Math.random() * open.length)]; g.goal = posts[g.post]; } }
      const gx = g.goal.x - r.x, gz = g.goal.z - r.z, d = Math.hypot(gx, gz), v = d < 0.05 ? 0 : Math.min(1.15, d * 2.4 + 0.15); if (v) { r.x += (gx / d) * Math.min(d, v * dt); r.z += (gz / d) * Math.min(d, v * dt); }
      g.p.face = v > 0.25 ? Math.atan2(gx, gz) : turnTo(posts[g.post], r);
      const clear = Math.hypot(cam.position.x - r.x, cam.position.z - r.z) > 0.9; g.p.show = clear && !(mode === 'view' && shown != null && Math.hypot(spots[shown].pos.x - r.x, spots[shown].pos.z - r.z) < 4); // never in front of the painting you are looking at
      g.p.step(dt, v); if (walking && near < 0.5 && near > 0.001) { pos.x += (dx / near) * (0.5 - near); pos.z += (dz / near) * (0.5 - near); } } };
  // where the camera stands when it follows the visitor: behind, a little to the right, never through a wall
  const chase = (p: THREE.Vector3, y: number, pt: number, out = new THREE.Vector3()) => { const cp = Math.cos(pt), dx = Math.sin(y) * cp, dz = Math.cos(y) * cp, rx = Math.cos(y) * 0.55, rz = -Math.sin(y) * 0.55, bx = p.x + rx, bz = p.z + rz; let d = cam.aspect < 1 ? 3.3 : 3.2;
    if (dx) d = Math.min(d, ((dx > 0 ? 4.3 : -4.3) - bx) / dx); if (dz) d = Math.min(d, ((dz > 0 ? -0.75 : -L + 0.35) - bz) / dz); d = Math.max(0.05, d); return out.set(bx + dx * d, Math.max(0.35, Math.min(4.6, 1.78 - Math.sin(pt) * d)), bz + dz * d); };

  // ---------- visitor ----------
  const EYE = 1.64; let mode: 'out' | 'move' | 'walk' | 'view' = 'out', yaw = 0, pitch = 0, yawT = 0, pitchT = 0, goal: THREE.Vector3 | null = null, shown: number | null = null, touring = false, tourAt = 0;
  const pos = V(0, EYE, T + 7), vel = V(), keys = new Set<string>(), joy = { x: 0, y: 0 }; let before = { p: pos.clone(), yaw: 0 }, stride = 0, quiet = 0;
  let door = 0, doorT = 0;
  type Tween = { t: number; d: number; step(k: number): void; end?(): void }; let tween: Tween | null = null;
  const hungUp = arts.filter((a) => !a.empty).length || arts.length; // the tour and the arrows skip empty frames (real drawings come first in the list)
  const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const run = (d: number, step: (k: number) => void, end?: () => void) => { tween = { t: 0, d: opt.calm ? 0.01 : d, step, end }; };
  const turn = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const fly = (p: THREE.Vector3, y: number, pt: number, d: number, end?: () => void) => { const p0 = pos.clone(), y0 = yaw, y1 = turn(yaw, y), q0 = pitch; goal = null; vel.set(0, 0, 0); run(d, (k) => { const e = ease(k); pos.lerpVectors(p0, p, e); yaw = yawT = y0 + (y1 - y0) * e; pitch = pitchT = q0 + (pt - q0) * e; }, end); };
  const blocks = [{ x: caseX, z: caseZ, rx: 1.15, rz: 0.85 }, ...(easels ? [{ x: -2.5, z: -B * 2, rx: 0.85, rz: 0.85 }, { x: 2.5, z: -B * 2, rx: 0.85, rz: 0.85 }] : [])];
  const clampTo = (p: THREE.Vector3) => { p.x = Math.min(3.35, Math.max(-3.35, p.x)); p.z = Math.min(-0.9, Math.max(-L + 1.5, p.z)); for (const b of blocks) { const dx = (p.x - b.x) / b.rx, dz = (p.z - b.z) / b.rz, r = Math.hypot(dx, dz); if (r < 1) { const k = 1 / Math.max(r, 0.001); p.x = b.x + (r < 0.001 ? b.rx : dx * k * b.rx); p.z = b.z + dz * k * b.rz; } } return p; };

  function enter() { if (mode !== 'out') return; mode = 'move'; doorT = 1; const z0 = pos.z; hooks.entering(); halo.visible = false;
    const p = who === 'none' ? null : folk[who] || null; Object.values(folk).forEach((f) => { if (f !== p) f.show = false; });
    if (p) { lead = p; const a = p.root.position.clone(), b = V(0, 0, T + 0.9), c = V(0, 0, -4), p0 = pos.clone(), p1 = chase(c, 0, 0), d1 = a.distanceTo(b), all = d1 + b.distanceTo(c), was = V(); stride = 0;
      run(6.4, (k) => { const s = Math.max(0, Math.min(1, (k - 0.12) / 0.8)) * all, q = s < d1 ? V().lerpVectors(a, b, s / d1) : V().lerpVectors(b, c, (s - d1) / (all - d1)); was.copy(q).sub(p.root.position); if (was.length() > 0.001) p.face = Math.atan2(was.x, was.z); else if (k < 0.12) p.face = Math.PI; stride = k > 0.12 && k < 0.92 ? all / (6.4 * 0.8) : 0; p.root.position.copy(q); const e = ease(Math.max(0, (k - 0.15) / 0.85)); pos.lerpVectors(p0, p1, e); pitch = pitchT = 0; },
        () => { mode = 'walk'; pos.copy(c).setY(EYE); third = 1; stride = 0; doorT = 0; hooks.inside(); }); return; }

    run(5.2, (k) => { const e = ease(Math.max(0, (k - 0.2) / 0.8)); pos.set(0, EYE + (pos.y - EYE) * 0.9, z0 + (-2.1 - z0) * e); pitch = pitchT = pitch * 0.94; }, () => { mode = 'walk'; pos.y = EYE; doorT = 0; hooks.inside(); }); }
  const follows = () => !!lead && !eyesOnly;
  // where the camera stands in front of the closed gate
  const gate = () => { const tan = Math.tan((cam.fov * Math.PI) / 360); return V(0, 2.2, T + Math.max(4.35 / tan, 1.85 / (tan * cam.aspect))); };
  // LEAVE: the camera backs out through the door, your person walks out after it, the door closes
  function leave() { if (mode === 'out') return; setTour(false); if (shown != null) { shown = null; hooks.label(null); } mode = 'move'; goal = null; keys.clear(); joy.x = joy.y = 0; vel.set(0, 0, 0); third = 0; door = doorT = 1; yaw = yawT = pitch = pitchT = 0;
    const p0 = V(0, EYE, -1.4), p1 = gate(), p = lead, id = p?.id as Who | undefined, a = V(0, 0, -4.6), b = V(0, 0, T + 0.9), c = V(id ? DOORWAY[id] : 0, 0, T + 1.05), d1 = a.distanceTo(b), all = d1 + b.distanceTo(c), was = V(); pos.copy(p0); if (p) { p.root.position.copy(a); p.face = p.root.rotation.y = 0; }
    run(5.6, (k) => { pos.lerpVectors(p0, p1, ease(k)); if (k > 0.86) doorT = 0; if (!p) return; const s = Math.max(0, Math.min(1, (k - 0.04) / 0.84)) * all, q = s < d1 ? V().lerpVectors(a, b, s / d1) : V().lerpVectors(b, c, (s - d1) / (all - d1)); was.copy(q).sub(p.root.position); if (was.length() > 0.001) p.face = Math.atan2(was.x, was.z); stride = k > 0.04 && k < 0.88 ? all / (5.6 * 0.84) : 0; p.root.position.copy(q); },
      () => { mode = 'out'; doorT = 0; stride = 0; lead = null; fit(); for (const f of Object.values(folk)) { const w = f.id as Who; f.root.position.set(DOORWAY[w], 0, f === p ? T + 1.05 : T + 0.65); f.face = -Math.sign(DOORWAY[w]) * 0.22; f.show = true; } hooks.outside(); }); }
  function view(i: number) { const s = spots[i]; if (!s) return; if (mode === 'out') { door = doorT = 0; hooks.inside(); } if (mode !== 'view') before = { p: mode === 'out' ? V(0, EYE, -2.1) : pos.clone().setY(EYE), yaw: mode === 'out' ? 0 : yaw };
    if (mode === 'out' && who !== 'none' && folk[who]) { lead = folk[who]!; lead.root.position.set(0, 0, -2.1); Object.values(folk).forEach((f) => (f.show = false)); halo.visible = false; } if (third > 0.5 && mode !== 'view') pos.copy(cam.position); third = 0;
    mode = 'view'; shown = i; hooks.label(i); detail(i); const tan = Math.tan((cam.fov * Math.PI) / 360), narrow = cam.aspect < 1, dist = Math.max(s.h / 2 / tan / (narrow ? 0.55 : 0.88), s.w / 2 / (tan * cam.aspect) / (narrow ? 0.86 : 0.56));
    const y = Math.atan2(s.normal.x, s.normal.z), right = V(Math.cos(y), 0, -Math.sin(y)), p = s.pos.clone().addScaledVector(s.normal, dist); if (narrow) p.y -= dist * tan * 0.34; else p.addScaledVector(right, dist * tan * cam.aspect * 0.28);
    fly(p, y, -Math.asin(s.normal.y), 1.5, () => { tourAt = performance.now() + 4800; }); }
  function close() { if (mode !== 'view') return; setTour(false); shown = null; hooks.label(null); mode = 'move'; const home = clampTo(before.p.clone()), f = follows(); fly(f ? chase(home, before.yaw, 0) : home, before.yaw, 0, 1.1, () => { mode = 'walk'; pos.copy(home); third = f ? 1 : 0; }); if (lead) lead.root.position.copy(home).setY(0); }
  // through a year gate: the leaves swing open, you walk in, the page swaps the hall
  function go(id: string) { const i = gates.findIndex((g) => g.id === id); if (mode !== 'walk' || i < 0) return; const b = bays[gateBays[i]], n = V(0, 0, 1).transformDirection(b.m), c = V(0, 0, 0).applyMatrix4(b.m), y = Math.atan2(n.x, n.z);
    if (!gates[i].open) { goal = clampTo(c.clone().addScaledVector(n, 2.4).setY(EYE)); yawT = turn(yaw, y); pitchT = 0.2; return; }
    mode = 'move'; goal = null; keys.clear(); vel.set(0, 0, 0); joy.x = joy.y = 0; hooks.near(null); ajarT[i] = 1; const p = follows() ? lead : null, from = pos.clone().setY(0), a = c.clone().addScaledVector(n, 1.7), z = c.clone().addScaledVector(n, -1.1), d1 = from.distanceTo(a), all = d1 + a.distanceTo(z), was = V(), p0 = cam.position.clone(), p1 = c.clone().addScaledVector(n, p ? 1.9 : 0.4).setY(EYE), y0 = yaw, y1 = turn(yaw, y), q0 = pitch, d = Math.min(7, Math.max(3, all / 1.6)); let sent = false; third = 0; pos.copy(p0);
    run(d, (k) => { const e = ease(k), t = Math.min(1, k * 1.6); pos.lerpVectors(p0, p1, e); if (pos.z > -L + 1.6) { const w = clampTo(pos.clone()); pos.x = w.x; pos.z = w.z; } yaw = yawT = y0 + (y1 - y0) * ease(t); pitch = pitchT = q0 * (1 - t);
      if (p) { const s = Math.min(1, k * 1.08) * all, q = s < d1 ? clampTo(V().lerpVectors(from, a, s / Math.max(0.01, d1))) : V().lerpVectors(a, z, (s - d1) / (all - d1)); was.copy(q).sub(p.root.position).setY(0); if (was.length() > 0.001) p.face = Math.atan2(was.x, was.z); stride = all / d; p.root.position.set(q.x, 0, q.z); }
      if (!sent && k > 0.84) { sent = true; hooks.hall(id); } }); }
  function setTour(on: boolean) { if (touring === on) return; touring = on; hooks.touring(on); }
  function tour(on = !touring) { if (on) { setTour(true); view(shown == null ? 0 : (shown + 1) % hungUp); } else setTour(false); }

  // ---------- input: drag = look, click = walk there / open a painting, wheel + keys = walk ----------
  const el = renderer.domElement, ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), ground = new THREE.Plane(V(0, 1, 0), 0), hit = V(); let drag: { id: number; x: number; y: number; moved: number } | null = null, hover: { x: number; y: number } | null = null;
  const ac = new AbortController(), on = (t: EventTarget, e: string, f: (ev: any) => void, o = {}) => t.addEventListener(e, f, { signal: ac.signal, ...o });
  const aim = (x: number, y: number) => { const r = el.getBoundingClientRect(); mouse.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, cam); const a = ray.intersectObjects(pick, false)[0]; const g = ray.ray.intersectPlane(ground, hit); return { to: a?.object.userData.to as string | undefined, gate: a && a.object.userData.gate != null ? (a.object.userData.gate as number) : null, art: a && a.distance < 42 ? (a.object.userData.art as number) : null, floor: g && Math.abs(hit.x) < HW && hit.z < 0 && hit.z > -L && (!a || a.distance > hit.distanceTo(cam.position)) ? hit : null }; };
  on(el, 'pointerdown', (e: PointerEvent) => { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; try { el.setPointerCapture(e.pointerId); } catch {} });
  on(el, 'pointermove', (e: PointerEvent) => { if (e.pointerType === 'mouse') hover = { x: e.clientX, y: e.clientY }; if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (mode === 'walk' && drag.moved > 6) { const k = e.pointerType === 'mouse' ? 0.0032 : 0.0052; yawT += dx * k; pitchT = Math.max(-0.7, Math.min(0.7, pitchT + dy * k)); el.classList.add('drag'); } });
  const up = (e: PointerEvent) => { if (!drag || drag.id !== e.pointerId) return; const tap = drag.moved <= 6 && e.type === 'pointerup'; drag = null; el.classList.remove('drag'); if (!tap) return;
    if (mode === 'out') { aim(e.clientX, e.clientY); for (const f of Object.values(folk)) if (ray.intersectObject(f.box, false).length) { who = f.id; hooks.chose(f.id); return; } return enter(); } if (mode === 'view') { const to = aim(e.clientX, e.clientY).to; return to != null && arts[shown!]?.prop === 'map' ? hooks.hall(to) : close(); } if (mode !== 'walk') return; const a = aim(e.clientX, e.clientY); if (a.gate === -1) hooks.hall(''); else if (a.gate != null) go(gates[a.gate].id); else if (a.art != null) view(a.art); else if (a.floor) goal = clampTo(a.floor.clone().setY(EYE)); };
  on(el, 'pointerup', up); on(el, 'pointercancel', up); on(el, 'pointerleave', () => { hover = null; });
  on(el, 'wheel', (e: WheelEvent) => { if (mode !== 'walk' || e.ctrlKey) return; e.preventDefault(); goal = null; const k = Math.max(-1, Math.min(1, -e.deltaY / 60)) * 0.7; vel.x += -Math.sin(yaw) * k; vel.z += -Math.cos(yaw) * k; }, { passive: false });
  const MOVE: Record<string, string> = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr' };
  on(window, 'keydown', (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (/INPUT|TEXTAREA|SELECT/.test(t?.tagName) || t?.isContentEditable || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return; const r = host.getBoundingClientRect(); if (r.bottom < innerHeight * 0.4) return;
    if (mode === 'view') { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setTour(false); view((shown! + (e.key === 'ArrowRight' ? 1 : -1) + hungUp) % hungUp); } return; }
    if (mode === 'walk' && MOVE[e.code]) { e.preventDefault(); keys.add(MOVE[e.code]); goal = null; } });
  on(window, 'keyup', (e: KeyboardEvent) => keys.delete(MOVE[e.code])); on(window, 'blur', () => keys.clear());

  const fit = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setPixelRatio(still4 ? crisp : ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 70 : 58; cam.updateProjectionMatrix(); if (mode === 'out') { pos.copy(gate()); pitch = pitchT = 0; } };
  const ro = new ResizeObserver(fit); ro.observe(host); fit();

  // ---------- frame loop ----------
  let last = performance.now(), raf = 0, slow = 0, settle = last + 6000, visible = true; const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }); io.observe(host);
  let close2: string | null = null; // the gate you are standing at
  function loop(now: number) { raf = 0; if (!visible || document.hidden) return; raf = requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; time.value += opt.calm ? 0 : dt;
    const near = mode === 'view' && !tween; if (near !== still4) { still4 = near; settle = Math.max(settle, now + 1500); if (ratio < crisp) fit(); }
    if (raw < 0.2 && now > settle && !still4) { slow = slow * 0.96 + raw * 0.04; if (slow > 0.0215 && ratio > least) { ratio = Math.max(least, ratio * 0.88); settle = now + 1500; slow = 0.016; fit(); } } // weak graphics: fewer pixels, same picture
    if (tween) { const tw = tween; tw.t += dt; const k = Math.min(1, tw.t / tw.d); tw.step(k); if (k >= 1 && tween === tw) { tween = null; tw.end?.(); } }
    else if (mode === 'walk') { if (keys.has('tl')) yawT += 1.7 * dt; if (keys.has('tr')) yawT -= 1.7 * dt; const f = (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0) - joy.y, s = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + joy.x, n = Math.max(1, Math.hypot(f, s)), SP = follows() ? 1.3 : 1.7; /* a slow museum stroll */ const want = V((-Math.sin(yaw) * f + Math.cos(yaw) * s) / n, 0, (-Math.cos(yaw) * f - Math.sin(yaw) * s) / n).multiplyScalar(SP);
      if (joy.x || joy.y) goal = null; if (goal) { const d = goal.clone().sub(pos).setY(0), len = d.length(); if (len < 0.08) goal = null; else want.copy(d.multiplyScalar(Math.min(SP * 1.15, len * 2.2) / len)); }
      vel.lerp(want, 1 - Math.exp(-dt * 7)); const was = pos.clone(); pos.addScaledVector(vel, dt); clampTo(pos); if (goal && was.distanceTo(pos) < 0.002 && vel.length() > 0.5) goal = null; pos.y = EYE + (opt.calm || follows() ? 0 : Math.sin(time.value * 8.5) * 0.012 * Math.min(1, vel.length() / 2)); }
    if (mode === 'view' && touring && !tween && now > tourAt) { if (shown! + 1 >= hungUp) close(); else view(shown! + 1); }
    const q = 1 - Math.exp(-dt * 14); yaw += (yawT - yaw) * q; pitch += (pitchT - pitch) * q; door += (doorT - door) * (1 - Math.exp(-dt * (opt.calm ? 60 : 1.7)));
    ajar.forEach((a, i) => (ajar[i] = a + (ajarT[i] - a) * (1 - Math.exp(-dt * (opt.calm ? 60 : 2.6)))));
    leaves.forEach((l, i) => { l.o.rotation.y = l.ry - l.s * (l.gate == null ? door : ajar[l.gate]) * 1.5; if (twin[i]) twin[i].rotation.y = l.o.rotation.y; });
    third += ((mode === 'walk' && follows() ? 1 : 0) - third) * (mode === 'walk' ? 1 - Math.exp(-dt * 5) : 0);
    cam.position.copy(pos); if (third > 0.001) cam.position.lerp(chase(pos, yaw, pitch, at), third); cam.rotation.set(pitch, yaw, 0, 'YXZ');
    if (mode === 'out') { for (const f of Object.values(folk)) { const on = f.id === who; f.root.position.z += (T + (on ? 1.05 : 0.65) - f.root.position.z) * (1 - Math.exp(-dt * 5)); f.step(dt, 0); if (on) halo.position.set(f.root.position.x, 0.014, f.root.position.z); } halo.visible = who !== 'none' && !!folk[who]; }
    else for (const f of Object.values(folk)) { let sp = 0; if (f === lead) { if (mode === 'walk') { f.root.position.set(pos.x, 0, pos.z); sp = vel.length(); if (sp > 0.2) { f.face = Math.atan2(vel.x, vel.z); quiet = 0; } else if ((quiet += dt) > 0.7 && quiet < 0.9) { let best = 3.6; for (const s of spots) { const d = Math.hypot(s.pos.x - pos.x, s.pos.z - pos.z); if (d < best) { best = d; f.face = Math.atan2(s.pos.x - pos.x, s.pos.z - pos.z); } } } } // standing still: turn to the nearest painting
        else sp = stride; f.show = mode === 'view' ? false : (doorT === 1 || pos.z > 0 || ajarT.includes(1)) && mode === 'move' ? true : follows() && (mode !== 'walk' || Math.hypot(cam.position.x - pos.x, cam.position.z - pos.z) > 0.95); } if (f.show || f.alpha > 0.03) f.step(dt, sp); else { f.root.visible = false; f.twins.forEach((t) => (t.visible = false)); } }
    guests(dt);
    follow.position.set(cam.position.x - Math.sin(yaw) * 0.6, cam.position.y + 0.75, cam.position.z - Math.cos(yaw) * 0.6); if (third > 0.5) follow.position.set(pos.x + Math.sin(yaw) * 0.9, 2.75, pos.z + Math.cos(yaw) * 0.9); front.visible = pos.z > -1;
    { let n: string | null = null; if (mode === 'walk') { if (front0) { let best = 3.1; gateBays.forEach((b, i) => { const e = bays[b].m.elements, d = Math.hypot(pos.x - e[12], pos.z - e[14]); if (d < best) { best = d; n = gates[i].id; } }); } else if (pos.z > -2.2) n = ''; }
      if (n !== close2) { close2 = n; const g = gates.find((x) => x.id === n); hooks.near(n == null ? null : { id: n, text: !g ? 'Back to the entrance hall' : g.open ? `Enter ${g.plate}` : g.sub }); } }
    let m = 0; if (mode === 'walk' && hover && !drag) { const a = aim(hover.x, hover.y); el.style.cursor = a.art != null ? 'zoom-in' : a.gate != null || a.floor ? 'pointer' : 'grab'; if (a.art == null && a.gate == null && a.floor) { mark.position.x = a.floor.x; mark.position.z = a.floor.z; m = 0.8; } } else if (goal) { mark.position.x = goal.x; mark.position.z = goal.z; m = 0.6; } else el.style.cursor = mode !== 'view' ? 'pointer' : hover && arts[shown!]?.prop === 'map' && aim(hover.x, hover.y).to != null ? 'pointer' : 'zoom-out';
    const mm = mark.material as THREE.MeshBasicMaterial; mm.opacity += (m - mm.opacity) * q; mark.visible = mm.opacity > 0.02;
    renderer.render(scene, cam); }
  on(document, 'visibilitychange', () => { if (!document.hidden && visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } });

  if (opt.start) { mode = 'walk'; const i = gateBays[gates.findIndex((g) => g.id === opt.start)]; if (i == null) pos.set(0, EYE, -4); else { const n = V(0, 0, 1).transformDirection(bays[i].m); pos.setFromMatrixPosition(bays[i].m).addScaledVector(n, 2.6).setY(EYE); yaw = yawT = Math.atan2(-n.x, -n.z); } }
  await loaded; if (!small) for (let i = 0; i < easels; i++) detail(i, true); // the two easels are seen from nearby all the time
  renderer.compile(scene, cam); raf ||= requestAnimationFrame(loop); hooks.ready(); if (opt.start) hooks.inside();
  const late = (e: unknown) => console.warn('[chitrashala] person', e); Promise.all((['m1', 'f1'] as Who[]).map((id) => meet(id).catch(late))).then(async () => { for (const [i, g] of GUESTS.entries()) await invite(g, i).catch(late); }); // the hall works without them
  return { enter, leave, go, view, close, tour, stick: (x, y) => { joy.x = x; joy.y = y; }, choose: (w) => { who = w; }, eyes: (on) => { eyesOnly = on; }, where: () => ({ x: pos.x, z: pos.z, mode }), destroy() { gone = true; ac.abort(); ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); visible = false; scene.traverse((o) => { const m = o as THREE.Mesh; if (!(o as THREE.SkinnedMesh).isSkinnedMesh) m.geometry?.dispose(); }); renderer.dispose(); renderer.forceContextLoss(); el.remove(); } };
}
