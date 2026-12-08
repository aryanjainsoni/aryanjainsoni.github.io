// Bucket-list memory photos — kept in IndexedDB (localStorage is far too small for images).
// Every record is ALREADY ENCRYPTED with the Gym vault key before it gets here ({iv, ct}), or {plain} if the lock is off.
// Settings → Full backup copies these records too (key "idb:bucket-photos"), still encrypted.
export type Sealed = { iv: string; ct: string } | { plain: string };
export type PhotoRec = { id: string; data: Sealed; at: string; caption?: string; kind?: 'video' }; // kind 'video' = data is a video data-URL

const DB = 'ascent', STORE = 'bucket-photos';
function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode), s = t.objectStore(STORE), req = fn(s);
    t.oncomplete = () => res(req ? (req as IDBRequest<T>).result : undefined); t.onerror = () => rej(t.error);
  });
}
export const getPhoto = (id: string) => tx<PhotoRec>('readonly', (s) => s.get(id));
// every change tells src/scripts/sync.ts (laptop ↔ phone) to upload it
const changed = <T,>(p: Promise<T>) => p.then((v) => { dispatchEvent(new Event('ascent:photos-changed')); return v; });
export const putPhoto = (rec: PhotoRec) => changed(tx('readwrite', (s) => { s.put(rec); }));
export const delPhoto = (id: string) => changed(tx('readwrite', (s) => { s.delete(id); }));
export const allPhotos = async () => (await tx<PhotoRec[]>('readonly', (s) => s.getAll())) ?? [];
export const putAllPhotos = (recs: PhotoRec[]) => changed(tx('readwrite', (s) => { recs.forEach((r) => s.put(r)); }));

// shrink a picked image to a small JPEG data-URL (≈100–200 KB)
export async function shrink(file: File, max = 1100, q = 0.8): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
  return c.toDataURL('image/jpeg', q);
}

// ---------- memory VIDEOS ----------
export const VIDEO_MAX_S = 60;
const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
/** decrypted data-URL → blob URL (a <video> plays a blob URL far better than a 10 MB data-URL) */
export async function videoUrl(dataUrl: string) { return URL.createObjectURL(await (await fetch(dataUrl)).blob()); }
/**
 * Re-record a picked video at ≤720p (~2.5 Mbps, with sound) so it stays small: about 10 MB for 30 s.
 * Runs in real time (a 30 s clip takes ~30 s). Longer than VIDEO_MAX_S → only the first VIDEO_MAX_S seconds are kept.
 * Already-small clips are kept as they are. Returns a data-URL (sealed by the caller).
 */
async function plays(b: Blob, total: number) {
  const u = URL.createObjectURL(b), t = document.createElement('video'); t.muted = true; t.preload = 'auto'; t.src = u;
  const full = () => t.videoWidth > 0 && (!Number.isFinite(t.duration) || t.duration >= total * 0.8); // not cut short
  const ok = await new Promise<boolean>((res) => { t.onloadeddata = () => res(full()); t.onerror = () => res(false); setTimeout(() => res(full()), 4000); });
  URL.revokeObjectURL(u); t.removeAttribute('src'); return ok;
}
export async function shrinkVideo(file: File, onProgress: (done: number, total: number) => void): Promise<{ url: string; cut: boolean }> {
  const src = URL.createObjectURL(file), v = document.createElement('video');
  v.src = src; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
  try {
    await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error('This video format cannot be read here.')); });
    const total = Math.min(v.duration || VIDEO_MAX_S, VIDEO_MAX_S), cut = (v.duration || 0) > VIDEO_MAX_S + 0.5;
    const small = file.size <= 12e6 && Math.max(v.videoWidth, v.videoHeight) <= 1280 && !cut;
    const mime = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      .find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m));
    const asIs = async () => { if (file.size > 40e6) throw new Error('This browser cannot shrink videos and this one is over 40 MB. Try a shorter clip.'); return { url: await toDataUrl(file), cut: false }; };
    if (small || !mime || !v.videoWidth || !(HTMLCanvasElement.prototype as { captureStream?: unknown }).captureStream) return asIs();
    const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas'); c.width = Math.round((v.videoWidth * k) / 2) * 2; c.height = Math.round((v.videoHeight * k) / 2) * 2;
    const g = c.getContext('2d')!, stream = c.captureStream(30);
    // sound: route the video through WebAudio into the recording (not to the speakers)
    // only when the audio engine really runs (it needs a recent tap) — a stalled audio track would cut the video short
    let ac: AudioContext | null = null;
    try {
      ac = new AudioContext(); await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 800))]);
      if (ac.state === 'running') { const dst = ac.createMediaStreamDestination(); ac.createMediaElementSource(v).connect(dst); dst.stream.getAudioTracks().forEach((t) => stream.addTrack(t)); }
      else { ac.close().catch(() => {}); ac = null; v.muted = true; }
    } catch { ac = null; v.muted = true; }
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000, audioBitsPerSecond: 96_000 }), parts: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    const stopped = new Promise<void>((res) => (rec.onstop = () => res()));
    let live = true;
    const draw = () => { if (!live) return; g.drawImage(v, 0, 0, c.width, c.height); onProgress(Math.min(v.currentTime, total), total); if (v.currentTime >= total || v.ended) return finish(); setTimeout(draw, 1000 / 30); };
    const finish = () => { if (!live) return; live = false; v.pause(); if (rec.state !== 'inactive') rec.stop(); };
    v.onended = finish;
    try { await v.play(); } catch { v.muted = true; await v.play(); }
    rec.start(1000); draw();
    await stopped; ac?.close().catch(() => {});
    const out = new Blob(parts, { type: mime.split(';')[0] });
    // some browsers record nothing (or only black) from a canvas — check it really plays, else keep the original
    if (out.size < total * 8000 || !(await plays(out, total))) return asIs();
    return { url: await toDataUrl(out.size < file.size || cut ? out : file), cut };
  } finally { URL.revokeObjectURL(src); v.removeAttribute('src'); v.load(); }
}
