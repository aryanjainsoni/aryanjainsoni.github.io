// SYNC — laptop ↔ phone for EVERYTHING private: Today habits (goals:*), Daily Log drafts (log:draft:*), DSA (dsa:*),
// targets (pref:settings), learned words (smart:vocab) and every key inside the Sādhana vault (diet, gym logs,
// scans, Rahasya wishes…) — vault keys travel as "v|<key>". NOT synced: Rahasya photos/videos (IndexedDB, too big).
// First sync of a device: "main" (laptop) uploads and replaces the cloud; "copy" (phone) takes the main copy exactly.
// Where: ONE secret gist on Aryan's own GitHub account, file "ascent-sync.json". The contents are
// AES-GCM encrypted in the browser with a key made from his sync passphrase — GitHub only sees ciphertext.
// Setup per device (Settings → Sync): a GitHub token with ONLY the "gist" scope + the sync passphrase.
// Both are kept inside the encrypted Sādhana vault (key "sync:cfg"), so sync runs only while the vault is open.
// Runs: when the vault opens, ~2 s after any goal change ('ascent:goals-changed'), when the tab comes back,
// and every 60 s while visible. Pulled changes fire 'ascent:goals-synced' so the Today board re-renders.
import { merge, type Remote, type Base, type Mode } from '../lib/syncmerge';

type Api = { get: <T>(k: string, d: T) => T; set: (k: string, v: unknown) => void; dump: () => Record<string, unknown>; apply: (c: Record<string, unknown>) => void };
type Cfg = { token: string; gist: string; key: string; salt: string; on: string };
const FILE = 'ascent-sync.json', DESC = 'Ascent sync (encrypted — do not edit)';
const GH = 'https://api.github.com';
const te = new TextEncoder(), td = new TextDecoder();
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

let api: Api | null = null, busy = false, again = false, timer = 0, lastRun = 0;
let state: { kind: 'off' | 'locked' | 'ok' | 'busy' | 'err'; msg?: string; at?: number } = { kind: 'locked' };

const cfg = (): Cfg | null => { const c = api?.get<Cfg | null>('sync:cfg', null); return c && c.token && c.gist && c.key ? c : null; };
const status = (s: typeof state) => { state = s; paint(); dispatchEvent(new CustomEvent('ascent:sync-status', { detail: s })); };

// ---------- crypto ----------
async function deriveKey(pass: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 310_000, hash: 'SHA-256' }, base, 256));
}
const aes = (raw: Uint8Array) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function seal(key: Uint8Array, text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv: b64(iv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(key), te.encode(text)))) };
}
const unseal = async (key: Uint8Array, d: { iv: string; ct: string }) =>
  td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.iv) }, await aes(key), unb64(d.ct)));

// ---------- GitHub ----------
async function gh(token: string, path: string, init: RequestInit = {}) {
  const r = await fetch(GH + path, { ...init, cache: 'no-store', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } });
  if (r.status === 401) throw new Error('GitHub token is wrong or expired — make a new one.');
  if (r.status === 403 || r.status === 404) throw new Error(r.status === 404 ? 'Sync file not found on GitHub (gist deleted?) — turn sync off and on again.' : 'GitHub refused (token needs the “gist” scope).');
  if (!r.ok) throw new Error(`GitHub error ${r.status}`);
  return r.json();
}
type FileBody = { app: 'ascent-sync'; v: 1; salt: string; iv?: string; ct?: string };
async function readGist(c: { token: string; gist: string }): Promise<FileBody> {
  const g = await gh(c.token, `/gists/${c.gist}`);
  const f = g.files?.[FILE];
  if (!f) throw new Error('Sync file missing in the gist.');
  const text = f.truncated ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content;
  return JSON.parse(text);
}
const writeGist = (c: Cfg, body: FileBody) =>
  gh(c.token, `/gists/${c.gist}`, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(body) } } }) });

// ---------- local data ----------
const isSynced = (k: string) => k.startsWith('goals:') || k.startsWith('log:draft:') || k.startsWith('dsa:') || k === 'pref:settings' || k === 'smart:vocab';
const VKEEP = new Set(['sync:cfg']); // vault keys that belong to this device only
const localMap = () => {
  const m: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (isSynced(k)) m[k] = localStorage.getItem(k)!; }
  const v = api?.dump() ?? {};
  for (const [k, x] of Object.entries(v)) if (!VKEEP.has(k) && x !== undefined) m['v|' + k] = JSON.stringify(x);
  return m;
};
const loadBase = (): Base | null => { try { return JSON.parse(localStorage.getItem('sync:base') || 'null'); } catch { return null; } };

// ---------- one sync round ----------
export async function syncNow() {
  const c = cfg();
  if (!api) return status({ kind: 'locked' });
  if (!c) return status({ kind: 'off' });
  if (!navigator.onLine) return status({ kind: 'err', msg: 'Offline — will sync when the internet is back.' });
  if (busy) { again = true; return; }
  busy = true; lastRun = Date.now(); status({ kind: 'busy', at: state.at });
  try {
    const key = unb64(c.key);
    const file = await readGist(c);
    const remote: Remote = file.ct ? JSON.parse(await unseal(key, { iv: file.iv!, ct: file.ct })).keys || {} : {};
    const base = loadBase();
    const first = localStorage.getItem('sync:first') as Mode | null;
    const mode: Mode = base ? 'normal' : first === 'local' || first === 'remote' ? first : Object.keys(remote).length ? 'remote' : 'local';
    if (mode === 'remote' && !Object.keys(remote).length) throw new Error('Your main device hasn’t uploaded yet — open the site on the laptop, unlock, then try again.');
    const out = merge(localMap(), remote, base || {}, Date.now(), mode);
    const changed = Object.keys(out.local), vault: Record<string, unknown> = {};
    for (const k of changed) {
      const v = out.local[k];
      if (k.startsWith('v|')) vault[k.slice(2)] = v == null ? undefined : JSON.parse(v);
      else v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
    }
    if (Object.keys(vault).length) api!.apply(vault);
    if (changed.includes('pref:settings')) dispatchEvent(new Event('ascent:prefs'));
    if (out.pushed) await writeGist(c, { app: 'ascent-sync', v: 1, salt: file.salt, ...(await seal(key, JSON.stringify({ keys: out.remote }))) });
    localStorage.setItem('sync:base', JSON.stringify(out.base)); localStorage.removeItem('sync:first');
    if (changed.length) dispatchEvent(new CustomEvent('ascent:goals-synced', { detail: { keys: changed } }));
    status({ kind: 'ok', at: Date.now() });
  } catch (e) {
    status({ kind: 'err', msg: e instanceof Error ? (e.name === 'OperationError' ? 'Wrong sync passphrase on this device.' : e.message) : 'Sync failed.', at: state.at });
  } finally {
    busy = false;
    if (again) { again = false; setTimeout(syncNow, 300); }
  }
}
const soon = (ms = 2000) => { clearTimeout(timer); timer = window.setTimeout(syncNow, ms); };

// ---------- turn on / off ----------
async function turnOn(token: string, pass: string, role: 'main' | 'copy') {
  if (!api) throw new Error('Unlock Sādhana first.');
  token = token.trim();
  if (!token) throw new Error('Paste the GitHub token.');
  if (pass.length < 6) throw new Error('Sync passphrase: at least 6 characters.');
  // find the existing sync gist (made on the other device), or create it
  let gist = '', salt = '';
  for (let page = 1; page <= 5 && !gist; page++) {
    const list = await gh(token, `/gists?per_page=100&page=${page}`);
    const hit = (list as { id: string; files: Record<string, unknown> }[]).find((g) => g.files && g.files[FILE]);
    if (hit) gist = hit.id;
    if ((list as unknown[]).length < 100) break;
  }
  if (!gist && role === 'copy') throw new Error('No sync found yet. Turn it on on your laptop (main device) first, then here.');
  if (gist) {
    const file = await readGist({ token, gist });
    salt = file.salt;
    const key = await deriveKey(pass, unb64(salt));
    if (file.ct) { try { await unseal(key, { iv: file.iv!, ct: file.ct }); } catch { throw new Error('This passphrase doesn’t match the one used on your other device.'); } }
    localStorage.removeItem('sync:base');
    localStorage.setItem('sync:first', role === 'main' ? 'local' : 'remote'); // main replaces the cloud · copy takes it exactly
    api.set('sync:cfg', { token, gist, key: b64(key), salt, on: new Date().toISOString() } satisfies Cfg);
  } else {
    const s = crypto.getRandomValues(new Uint8Array(16)); salt = b64(s);
    const key = await deriveKey(pass, s);
    const g = await gh(token, '/gists', { method: 'POST', body: JSON.stringify({ description: DESC, public: false, files: { [FILE]: { content: JSON.stringify({ app: 'ascent-sync', v: 1, salt } satisfies FileBody) } } }) });
    localStorage.removeItem('sync:base'); localStorage.setItem('sync:first', 'local'); // first device: upload everything
    api.set('sync:cfg', { token, gist: g.id, key: b64(key), salt, on: new Date().toISOString() } satisfies Cfg);
  }
  await syncNow();
}
function turnOff() { api?.set('sync:cfg', null); localStorage.removeItem('sync:base'); localStorage.removeItem('sync:first'); status({ kind: 'off' }); }

// ---------- Settings → Sync panel ----------
const ago = (t?: number) => { if (!t) return ''; const s = Math.round((Date.now() - t) / 1000); return s < 10 ? 'just now' : s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };
export const syncLine = () => {
  const s = state;
  return s.kind === 'off' ? 'Sync is off on this device.' : s.kind === 'locked' ? 'Unlock Sādhana to sync.' : s.kind === 'busy' ? 'Syncing…'
    : s.kind === 'ok' ? `✓ Synced ${ago(s.at)}` : `⚠ ${s.msg}`;
};
function paint() {
  const root = document.querySelector<HTMLElement>('[data-sync]');
  if (root) {
    const c = api ? cfg() : null;
    if (!api) root.innerHTML = `<p class="sd-note">🔒 Unlock Sādhana (passcode or fingerprint) to set up or use sync.</p>`;
    else if (c) root.innerHTML = `<p class="sd-note" data-sync-line>${syncLine()}</p>
      <div class="sd-btns"><button type="button" class="sd-btn" data-sync-now>⟳ Sync now</button><button type="button" class="sd-btn" data-sync-off>Turn off</button></div>
      <p class="sd-note small">Habits, diet, gym, body scans, Rahasya wishes, Daily Log drafts and DSA sync between your devices, encrypted, through a secret gist on your GitHub. Rahasya photos/videos stay on each device.</p>`;
    else if (!root.querySelector('form')) root.innerHTML = `<form class="sync-form" data-sync-form autocomplete="off">
      <p class="sd-note">Everything private — habits, diet, gym, Rahasya — the same on your laptop and phone. Do this once on <b>each</b> device: <b>laptop first</b>.</p>
      <ol class="sync-steps">
        <li>Make a GitHub token with only the <b>gist</b> box ticked: <a href="https://github.com/settings/tokens/new?scopes=gist&amp;description=Ascent%20sync" target="_blank" rel="noopener">open GitHub ↗</a> → set Expiration → <b>Generate token</b> → copy it.</li>
        <li>Paste it below and pick a <b>sync passphrase</b>. Use the same token and passphrase on your phone.</li>
      </ol>
      <label class="sync-f sd-in"><span>GitHub token</span><input name="token" type="password" autocomplete="off" spellcheck="false" placeholder="ghp_…" data-nosmart></label>
      <label class="sync-f sd-in"><span>Sync passphrase</span><input name="pass" type="password" autocomplete="new-password" placeholder="Same on every device" data-nosmart></label>
      <fieldset class="sync-role"><legend>This device is</legend>
        <label><input type="radio" name="role" value="main" checked> <span><b>Main</b> (laptop) — its data goes to the cloud and wins</span></label>
        <label><input type="radio" name="role" value="copy"> <span><b>Copy</b> (phone) — gets everything from the main device; its own old data here is replaced</span></label>
      </fieldset>
      <button type="submit" class="sd-btn wide">Turn on sync</button>
      <p class="sd-note small" data-sync-err role="alert"></p>
      <p class="sd-note small">🔒 Both stay inside your encrypted vault on this device. GitHub only stores scrambled data.</p>
    </form>`;
    else { const e = root.querySelector('[data-sync-err]'); if (e && state.kind === 'err') e.textContent = state.msg || ''; }
  }
  document.querySelectorAll<HTMLElement>('[data-sync-note]').forEach((el) => {
    const c = api ? cfg() : null;
    el.textContent = c ? `☁ Auto-sync on · ${syncLine().replace(/^✓ /, '')}` : 'Auto-sync is off — turn it on in Settings → Sync.';
  });
}
document.addEventListener('submit', async (e) => {
  const f = e.target as HTMLFormElement;
  if (!f.matches?.('[data-sync-form]')) return;
  e.preventDefault();
  const btn = f.querySelector<HTMLButtonElement>('button[type=submit]')!, err = f.querySelector('[data-sync-err]')!;
  btn.disabled = true; btn.textContent = 'Connecting…'; err.textContent = '';
  const fd = new FormData(f), role = fd.get('role') === 'copy' ? 'copy' : 'main';
  if (role === 'copy' && !confirm('This device will be replaced by your laptop’s data (habits, diet, gym, Rahasya). Continue?')) { btn.disabled = false; btn.textContent = 'Turn on sync'; return; }
  try { await turnOn(String(fd.get('token') || ''), String(fd.get('pass') || ''), role); f.remove(); paint(); }
  catch (x) { err.textContent = x instanceof Error ? x.message : 'Could not turn on sync.'; }
  finally { btn.disabled = false; btn.textContent = 'Turn on sync'; }
});
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('[data-sync-now]')) syncNow();
  if (t.closest('[data-sync-off]') && confirm('Turn off sync on this device? Your data stays here and on your other device.')) turnOff();
});

// ---------- wiring ----------
const onVault = (a: Api | null) => { api = a; if (a && cfg()) syncNow(); else status({ kind: a ? 'off' : 'locked' }); };
addEventListener('ascent:vault', (e) => onVault((e as CustomEvent<Api | null>).detail));
queueMicrotask(() => onVault((window as unknown as { __ascentVault?: Api | null }).__ascentVault ?? null));
addEventListener('ascent:goals-changed', () => { if (api && cfg()) soon(); });
addEventListener('ascent:data-changed', () => { if (api && cfg()) soon(); }); // vault saved (diet, gym, Rahasya…)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && api && cfg() && Date.now() - lastRun > 15_000) syncNow(); });
addEventListener('online', () => { if (api && cfg()) syncNow(); });
setInterval(() => { if (document.visibilityState === 'visible' && api && cfg()) { if (Date.now() - lastRun > 55_000) syncNow(); else paint(); } }, 20_000);
