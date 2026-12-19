// CHITRASHALA people: turns Microsoft Rocketbox models (MIT licence) into small web files.
// Usage: node tools/gallery-people.mjs <folder with the downloaded models>   → public/images/gallery/people/
import fs from 'fs'; import path from 'path'; import sharp from 'sharp';
const el = () => ({ addEventListener() {}, removeEventListener() {}, style: {}, set src(_) {} });
globalThis.window = globalThis.self = globalThis; globalThis.document = { createElementNS: el, createElement: el };
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend?.(); }); } };
const THREE = await import('three'); const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js'); const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
const { mergeVertices } = await import('three/examples/jsm/utils/BufferGeometryUtils.js');
const SRC = process.argv[2], OUT = 'public/images/gallery/people/'; fs.mkdirSync(OUT, { recursive: true });
const fbx = (f) => { const b = fs.readFileSync(path.join(SRC, f)); return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); };
const PEOPLE = [
  { id: 'm1', dir: 'Male_Adult_07', tex: 'm013', s: 'm' },
  { id: 'f1', dir: 'Female_Adult_14', tex: 'f017', s: 'f' },
];
const FACE = /Mouth|Eye|Cheek|brow|Jaw|Lip|Tongue|Masseter|Caninus|Nose/;
function clip(file, name, fps, bones) {
  const src = fbx(`anim/${file}.max.fbx`), c = src.animations[0], n = Math.max(2, Math.round(c.duration * fps)), tracks = []; let stride = 0;
  const times = Float32Array.from({ length: n + 1 }, (_, i) => (i / n) * c.duration);
  for (const t of c.tracks) { const [b, p] = t.name.split('.'); if (!bones.has(b) || FACE.test(b)) continue; const root = b === 'Bip01'; if (p === 'scale' || (p === 'position' && !root)) continue;
    const it = t.createInterpolant(), size = t.getValueSize(), v = new Float32Array((n + 1) * size); times.forEach((x, i) => v.set(it.evaluate(x), i * size));
    if (p === 'position') { const last = n * 3; stride = Math.hypot(v[last] - v[0], v[last + 2] - v[2]); for (let i = 0; i <= n; i++) { const k = i / n, dx = v[last] - v[0], dz = v[last + 2] - v[2]; if (i < n) { v[i * 3] -= dx * k; v[i * 3 + 2] -= dz * k; } } v[last] = v[0]; v[last + 2] = v[2]; } // walk on the spot
    const T = p === 'position' ? THREE.VectorKeyframeTrack : THREE.QuaternionKeyframeTrack; const k = new T(t.name, times, v); k.optimize?.(); tracks.push(k); }
  return { clip: new THREE.AnimationClip(name, c.duration, tracks), speed: stride / 100 / c.duration };
}
for (const P of PEOPLE) {
  const o = fbx(`${P.dir}/${P.dir}.fbx`); let mesh; o.traverse((x) => { if (x.isSkinnedMesh && /hipoly/.test(x.name)) mesh = x; });
  // one draw call per material, shared vertices
  const g = mesh.geometry, idx = [], groups = []; for (let m = 0; m < 3; m++) { const s = idx.length; for (const q of g.groups) if (q.materialIndex === m) for (let i = 0; i < q.count; i++) idx.push(q.start + i); groups.push([s, idx.length - s, m]); }
  for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(a)) g.deleteAttribute(a);
  g.clearGroups(); g.setIndex(idx); const merged = mergeVertices(g, 1e-4); groups.forEach((q) => merged.addGroup(...q)); mesh.geometry = merged;
  mesh.material = ['body', 'head', 'hair'].map((name) => new THREE.MeshStandardMaterial({ name })); mesh.name = 'person';
  const bones = new Set(); o.traverse((x) => x.isBone && bones.add(x.name)); o.animations = [];
  const C = [clip(`${P.s}_walk_neutral`, 'walk', 15, bones), clip(`${P.s}_idle_neutral_01`, 'idle', 8, bones), clip(`${P.s}_idle_look_around_01`, 'look', 10, bones)];
  const b0 = o.getObjectByName('Bip01'); console.log(P.id, 'rest', b0.position.toArray().map((v) => +v.toFixed(1)), b0.quaternion.toArray().map((v) => +v.toFixed(3)), 'parent', b0.parent.name, b0.parent.quaternion.toArray().map((v) => +v.toFixed(3)), '| walk0', C[0].clip.tracks.slice(0, 2).map((t) => t.name + ' ' + [...t.values.slice(0, 4)].map((v) => +v.toFixed(3))));
  for (const x of [...o.children]) if (x.isLight) o.remove(x);
  o.userData = { walkSpeed: +C[0].speed.toFixed(3) };
  const buf = await new GLTFExporter().parseAsync(o, { binary: true, animations: C.map((c) => c.clip), onlyVisible: false, includeCustomExtensions: false }); fs.writeFileSync(`${OUT}${P.id}.glb`, Buffer.from(buf));
  console.log(P.id, 'verts', merged.attributes.position.count, 'tris', idx.length / 3, 'walk m/s', C[0].speed.toFixed(2), 'glb KB', buf.byteLength >> 10);
  const { TGALoader } = await import('three/examples/jsm/loaders/TGALoader.js');
  for (const [name, out, size, q] of [['body_color', 'body', 1024, 82], ['body_normal', 'body-n', 512, 80], ['head_color', 'head', 1024, 84], ['head_normal', 'head-n', 512, 80], ['opacity_color', 'hair', 512, 84]]) {
    const b = fs.readFileSync(path.join(SRC, P.dir, `${P.tex}_${name}.tga`)), t = new TGALoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    let im = sharp(Buffer.from(t.data.buffer, t.data.byteOffset, t.data.byteLength), { raw: { width: t.width, height: t.height, channels: 4 } }); if (name !== 'opacity_color') im = im.removeAlpha(); const f = `${OUT}${P.id}-${out}.webp`; await im.resize(size).webp({ quality: q, alphaQuality: 90 }).toFile(f); console.log(f, t.width, fs.statSync(f).size >> 10, 'KB'); }
}
fs.copyFileSync(path.join(SRC, 'LICENSE.md'), OUT + 'LICENSE.txt');
