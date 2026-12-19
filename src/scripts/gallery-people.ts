// CHITRASHALA people. Models: Microsoft Rocketbox (MIT, see public/images/gallery/people/LICENSE.txt), made small by tools/gallery-people.mjs.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const DIR = '/images/gallery/people/';
export type Who = 'm1' | 'f1'; // the two a visitor can walk in as
export type Guest = 'm2' | 'm3' | 'f2' | 'f3'; // the others, standing at the paintings (their "look" clip is a thinking pose)
export type Person<T = Who> = { id: T; root: THREE.Group; box: THREE.Mesh; face: number; alpha: number; show: boolean; twins: THREE.SkinnedMesh[]; step(dt: number, speed: number): void };

let blob: THREE.Texture | null = null;
const shade = () => { if (blob) return blob; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.5, 'rgba(0,0,0,.38)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (blob = new THREE.CanvasTexture(c)); };

export async function person<T extends Who | Guest>(id: T, env: THREE.Texture | null): Promise<Person<T>> {
  const tl = new THREE.TextureLoader();
  const tex = async (n: string, colour = true) => { const t = await tl.loadAsync(`${DIR}${id}-${n}.webp`); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const [gltf, body, bodyN, head, headN, hair] = await Promise.all([new GLTFLoader().loadAsync(`${DIR}${id}.glb`), tex('body'), tex('body-n', false), tex('head'), tex('head-n', false), id === 'm3' ? null : tex('hair')]);
  const base = { envMap: env, envMapIntensity: 1.5 }, k = new THREE.Vector2(0.8, 0.8);
  const mats: Record<string, THREE.MeshStandardMaterial> = {
    body: new THREE.MeshStandardMaterial({ ...base, map: body, normalMap: bodyN, normalScale: k, roughness: 0.82 }),
    head: new THREE.MeshStandardMaterial({ ...base, map: head, normalMap: headN, normalScale: k, roughness: 0.6 }),
    hair: new THREE.MeshStandardMaterial({ ...base, map: hair, roughness: 0.7, alphaTest: 0.35, side: THREE.DoubleSide }),
  };
  const root = new THREE.Group(), model = gltf.scene; model.scale.setScalar(0.01); root.add(model);
  const twins: THREE.SkinnedMesh[] = []; // the same body for the floor reflection: it reads the same bones, so it needs no extra animation
  model.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; m.material = mats[(m.material as THREE.Material).name] || mats.body; m.frustumCulled = false;
    const t = new THREE.SkinnedMesh(m.geometry, m.material); t.bindMode = THREE.DetachedBindMode; t.bind(m.skeleton, new THREE.Matrix4()); t.frustumCulled = false; twins.push(t); });
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shade(), transparent: true, depthWrite: false })); spot.position.y = 0.008; spot.renderOrder = 3; root.add(spot);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.85, 0.6), new THREE.MeshBasicMaterial({ visible: false })); box.position.y = 0.92; root.add(box);

  const mixer = new THREE.AnimationMixer(model), act = (n: string) => mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, n));
  const walk = act('walk'), idle = act('idle'), look = act('look'), pace = (model.userData.walkSpeed as number) || 1.35; let w = 0, l = 0, still = /[23]/.test(id) ? Math.random() * 13 : 0;
  idle.time = Math.random() * 5; for (const a of [walk, idle, look]) a.play(); walk.setEffectiveWeight(0); look.setEffectiveWeight(0);
  const len = look.getClip().duration;
  return { id, root, box, face: 0, alpha: 1, show: true, twins,
    step(dt, speed) {
      const go = speed > 0.12; still = go ? 0 : still + dt; w += ((go ? 1 : 0) - w) * (1 - Math.exp(-dt * 9));
      const t = still % 13, looking = !go && t > 13 - len; if (!looking && l < 0.02) look.time = 0; l += ((looking && t < 12.6 ? 1 : 0) - l) * (1 - Math.exp(-dt * 4)); // now and then the person looks around
      walk.setEffectiveWeight(w); idle.setEffectiveWeight((1 - w) * (1 - l)); look.setEffectiveWeight((1 - w) * l); walk.timeScale = Math.max(0.6, speed / pace); mixer.update(dt);
      const r = this.root.rotation; r.y += Math.atan2(Math.sin(this.face - r.y), Math.cos(this.face - r.y)) * (1 - Math.exp(-dt * 8));
      this.alpha += ((this.show ? 1 : 0) - this.alpha) * (1 - Math.exp(-dt * 12)); const a = this.alpha, on = a > 0.03, fade = a < 0.97; root.visible = on; twins.forEach((m) => (m.visible = on));
      for (const m of Object.values(mats)) { m.opacity = a; if (m.transparent !== fade) { m.transparent = fade; m.needsUpdate = true; } } mats.hair.alphaTest = 0.35 * Math.min(1, a); (spot.material as THREE.MeshBasicMaterial).opacity = a;
    } };
}
