// SYNC MERGE — pure logic (no storage, no network). Used by src/scripts/sync.ts.
// Three-way merge per localStorage key: local value, remote value, and "base" = what both sides had at the
// last successful sync on this device. Only the side that changed since base wins; if both changed,
// tick maps ({id: true}) are combined and everything else keeps this device's version.

export type Remote = Record<string, { v: string | null; t: number }>; // v null = deleted (tombstone)
export type Base = Record<string, string>; // key -> hash of the value at the last sync

export const hash = (s: string | null | undefined) => {
  if (s == null) return '';
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + ':' + s.length;
};

const tickMap = (s: string | null | undefined): Record<string, unknown> | null => {
  if (!s) return null;
  try {
    const o = JSON.parse(s);
    return o && typeof o === 'object' && !Array.isArray(o) && Object.values(o).every((x) => typeof x === 'boolean') ? o : null;
  } catch { return null; }
};
// per-day ticks (goals:2026-12-08) and per-week ticks (goals:2026-W50)
const isTicks = (k: string) => /^goals:\d{4}-(\d{2}-\d{2}|W\d{1,2})$/.test(k);

export type MergeOut = {
  local: Record<string, string | null>; // keys to write on this device (null = remove)
  remote: Remote;                       // the new remote map
  base: Base;                           // the new base for this device
  pushed: boolean;                      // remote map changed → upload it
};

/** mode: 'normal' = 3-way merge. First sync of a device: 'local' = this device is the MAIN copy (laptop) and
 *  replaces the cloud; 'remote' = this device copies the main one exactly (its own old data is dropped). */
export type Mode = 'normal' | 'local' | 'remote';
export function merge(local: Record<string, string>, remote: Remote, base: Base, now: number, mode: Mode = 'normal'): MergeOut {
  const keys = new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(base)]);
  const outLocal: Record<string, string | null> = {}, outRemote: Remote = {}, outBase: Base = {};
  let pushed = false;
  for (const k of keys) {
    const l = local[k] ?? null, r = remote[k]?.v ?? null, b = base[k] ?? '';
    const lh = hash(l), rh = hash(r);
    const lCh = lh !== b, rCh = rh !== b;
    let f: string | null;
    if (mode === 'local') f = l;
    else if (mode === 'remote') f = r;
    else if (!lCh && !rCh) f = l;
    else if (lCh && !rCh) f = l;
    else if (!lCh && rCh) f = r;
    else if (lh === rh) f = l;
    else if (isTicks(k) && (tickMap(l) || !l) && (tickMap(r) || !r)) {
      const lo = tickMap(l) || {}, ro = tickMap(r) || {};
      // a tick done on either device stays done
      const m: Record<string, unknown> = { ...ro, ...lo };
      for (const id of Object.keys(ro)) if (ro[id] === true) m[id] = true;
      f = JSON.stringify(m);
    } else f = l;

    if (f !== l) outLocal[k] = f;
    if (f != null) {
      outRemote[k] = remote[k] && remote[k].v === f ? remote[k] : { v: f, t: now };
      outBase[k] = hash(f);
    } else if (remote[k] || base[k]) {
      // deleted: keep a tombstone for 60 days so the other device deletes it too
      const t = remote[k] && remote[k].v === null ? remote[k].t : now;
      if (now - t < 60 * 864e5) outRemote[k] = { v: null, t };
    }
    const before = remote[k], after = outRemote[k];
    if ((before?.v ?? undefined) !== (after?.v ?? undefined) || (!!before !== !!after)) pushed = true;
  }
  return { local: outLocal, remote: outRemote, base: outBase, pushed };
}
