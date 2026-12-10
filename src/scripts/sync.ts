// SYNC — laptop ↔ phone for EVERYTHING private, both ways (like a chat app): Today habits (goals:*), Daily Log
// drafts (log:draft:*), DSA (dsa:*), targets (pref:settings), learned words (smart:vocab), every key inside the
// Sādhana vault (diet, gym logs, scans, Rahasya wishes… as "v|<key>") and Rahasya photos/videos ("p|<id>" =
// caption/date; the media itself is its own encrypted file m/<id>.json).
// Where: a PRIVATE repo on Aryan's GitHub (default "ascent-sync"): sync.json = {salt, iv, ct}. Everything is
// AES-GCM encrypted in the browser with a key made from his sync passphrase — GitHub only sees ciphertext.
// Setup per device (Settings → Sync): a fine-grained token for ONLY that repo (Contents: read & write) + passphrase.
// Both are kept inside the encrypted Sādhana vault ("sync:cfg"), so sync runs only while the vault is open.
// First sync of a device: "main" (laptop) uploads and replaces the cloud; "copy" (phone) takes the main copy exactly.
// After that it is a normal two-way merge. Runs: on unlock, ~2 s after any change, on tab focus, every 20 s
// while visible (a cheap ETag check). Pulled changes fire 'ascent:goals-synced' / 'ascent:vault-synced'.
import { merge, type Remote, type Base, type Mode } from '../lib/syncmerge';
import { allPhotos, getPhoto, putPhoto, delPhoto, type PhotoRec, type Sealed } from '../lib/photos';

type Api = {
  get: <T>(k: string, d: T) => T; set: (k: string, v: unknown) => void; dump: () => Record<string, unknown>; apply: (c: Record<string, unknown>) => void;
  seal: (t: string) => Promise<Sealed>; open: (d: Sealed) => Promise<string>;
};
type Cfg = { token: string; repo: string; key: string; salt: string; on: string };
const GH = 'https://api.github.com', DATA = 'sync.json', MEDIA_MAX = 70 * 1024 * 1024;
const te = new TextEncoder(), td = new TextDecoder();
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0));

let api: Api | null = null, busy = false, again = false, timer = 0, lastRun = 0, applying = false;
let state: { kind: 'off' | 'locked' | 'ok' | 'busy' | 'err'; msg?: string; at?: number } = { kind: 'locked' };
let cache: { etag: string; sha: string; body: FileBody | null } = { etag: '', sha: '', body: null };

const cfg = (): Cfg | null => { const c = api?.get<Cfg | null>('sync:cfg', null); return c && c.token && c.repo && c.key ? c : null; };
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

// ---------- GitHub (Contents API on one private repo) ----------
class GhErr extends Error { constructor(public code: number, msg: string) { super(msg); } }
async function gh(token: string, path: string, init: RequestInit & { accept?: string; etag?: string } = {}) {
  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: init.accept || 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (init.body) headers['Content-Type'] = 'application/json';
  if (init.etag) headers['If-None-Match'] = init.etag;
  const r = await fetch(GH + path, { ...init, cache: 'no-store', headers });
  if (r.status === 304) return { r, data: null };
  if (r.status === 401) throw new GhErr(401, 'GitHub token is wrong or expired — make a new one.');
  if (r.status === 403) throw new GhErr(403, 'GitHub refused — the token needs Contents: Read and write on the sync repo.');
  if (!r.ok && r.status !== 404 && r.status !== 409 && r.status !== 422) throw new GhErr(r.status, `GitHub error ${r.status}`);
  return { r, data: r.status === 204 ? null : init.accept?.includes('raw') && r.ok ? await r.text() : await r.json().catch(() => null) };
}
// Everything lives on the branch "sync", NOT the default branch: GitHub only counts commits on the default branch
// as contributions, so auto-sync never fills Aryan's contribution graph with fake commits.
const BRANCH = 'sync';
const path = (c: { repo: string }, f: string) => `/repos/${c.repo}/contents/${f}`;
const ref = `?ref=${BRANCH}`;
let branchOk = '';
async function ensureBranch(c: { token: string; repo: string }) {
  if (branchOk === c.repo) return;
  const has = await gh(c.token, `/repos/${c.repo}/git/ref/heads/${BRANCH}`);
  if (has.r.status !== 404) { branchOk = c.repo; return; }
  const repo = (await gh(c.token, `/repos/${c.repo}`)).data as { default_branch?: string };
  const def = repo?.default_branch || 'main';
  let head = await gh(c.token, `/repos/${c.repo}/git/ref/heads/${def}`);
  if (head.r.status === 404 || head.r.status === 409) { // brand-new empty repo: give it a first commit to branch from
    await gh(c.token, path(c, 'README.md'), { method: 'PUT', body: JSON.stringify({ message: 'init', content: b64(te.encode('# ascent-sync\nEncrypted sync data for Ascent (branch: sync). Do not edit.\n')) }) });
    head = await gh(c.token, `/repos/${c.repo}/git/ref/heads/${def}`);
  }
  const sha = (head.data as { object?: { sha?: string } })?.object?.sha;
  if (!sha) throw new GhErr(500, 'Could not prepare the sync branch on GitHub.');
  const made = await gh(c.token, `/repos/${c.repo}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${BRANCH}`, sha }) });
  if (!made.r.ok && made.r.status !== 422) throw new GhErr(made.r.status, 'Could not create the sync branch on GitHub.');
  branchOk = c.repo;
}
type FileBody = { app: 'ascent-sync'; v: 2; salt: string; iv?: string; ct?: string };
/** read a file: {text, sha} · null = not there. Files over 1 MB come back without content → fetch raw. */
async function readFile(c: { token: string; repo: string }, f: string, etag = ''): Promise<{ text: string; sha: string; etag: string } | null | 'same'> {
  const { r, data } = await gh(c.token, path(c, f) + ref, { etag });
  if (r.status === 304) return 'same';
  if (r.status === 404) { if (f === DATA) { const repo = await gh(c.token, `/repos/${c.repo}`); if (repo.r.status === 404) throw new GhErr(404, `Repo “${c.repo}” not found — check the name, and that the token can see it.`); } return null; }
  const d = data as { content?: string; encoding?: string; sha: string };
  const text = d.encoding === 'base64' && d.content ? td.decode(unb64(d.content)) : String((await gh(c.token, path(c, f) + ref, { accept: 'application/vnd.github.raw' })).data ?? '');
  return { text, sha: d.sha, etag: r.headers.get('ETag') || '' };
}
async function writeFile(c: Cfg, f: string, text: string, sha?: string) {
  const { r, data } = await gh(c.token, path(c, f), { method: 'PUT', body: JSON.stringify({ message: `sync ${f}`, branch: BRANCH, content: b64(te.encode(text)), ...(sha ? { sha } : {}) }) });
  if (r.status === 409 || (r.status === 422 && sha)) throw new GhErr(409, 'conflict'); // the other device wrote first → run again
  if (r.status === 422) return ''; // media file already there
  return (data as { content?: { sha?: string } })?.content?.sha || '';
}
async function deleteFile(c: Cfg, f: string) {
  try { const cur = await readFile(c, f); if (cur && cur !== 'same') await gh(c.token, path(c, f), { method: 'DELETE', body: JSON.stringify({ message: `sync delete ${f}`, branch: BRANCH, sha: cur.sha }) }); } catch { /* best effort */ }
}

// ---------- local data ----------
const isSynced = (k: string) => k.startsWith('goals:') || k.startsWith('log:draft:') || k.startsWith('dsa:') || k === 'pref:settings' || k === 'smart:vocab';
const VKEEP = new Set(['sync:cfg']); // vault keys that belong to this device only
let photoIdx: Record<string, string> | null = null; // "p|id" -> meta JSON, rebuilt after any photo change
const meta = (p: PhotoRec) => JSON.stringify({ at: p.at, caption: p.caption || '', kind: p.kind || '' });
async function localMap() {
  const m: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (isSynced(k)) m[k] = localStorage.getItem(k)!; }
  for (const [k, x] of Object.entries(api?.dump() ?? {})) if (!VKEEP.has(k) && x !== undefined) m['v|' + k] = JSON.stringify(x);
  if (!photoIdx) { photoIdx = {}; for (const p of await allPhotos()) photoIdx['p|' + p.id] = meta(p); }
  return { ...m, ...photoIdx };
}
const loadBase = (): Base | null => { try { return JSON.parse(localStorage.getItem('sync:base') || 'null'); } catch { return null; } };

// ---------- one sync round ----------
export async function syncNow() {
  const c = cfg();
  if (!api) return status({ kind: 'locked' });
  if (!c) return status({ kind: 'off' });
  if (!navigator.onLine) return status({ kind: 'err', msg: 'Offline — will sync when the internet is back.' });
  if (busy) { again = true; return; }
  busy = true; lastRun = Date.now();
  const quiet = state.kind === 'ok'; // routine checks don't flash "Syncing…"
  if (!quiet) status({ kind: 'busy', at: state.at });
  let photosTouched = false;
  try {
    const key = unb64(c.key);
    await ensureBranch(c);
    const got = await readFile(c, DATA, cache.body ? cache.etag : '');
    if (got === 'same') { /* nothing new on GitHub */ }
    else if (got) cache = { etag: got.etag, sha: got.sha, body: JSON.parse(got.text) };
    else cache = { etag: '', sha: '', body: null };
    const file = cache.body;
    if (!file) throw new GhErr(404, 'Sync data missing on GitHub — turn sync off and on again on your laptop.');
    const remote: Remote = file.ct ? JSON.parse(await unseal(key, { iv: file.iv!, ct: file.ct })).keys || {} : {};
    const base = loadBase();
    const first = localStorage.getItem('sync:first') as Mode | null;
    const mode: Mode = base ? 'normal' : first === 'local' || first === 'remote' ? first : Object.keys(remote).length ? 'remote' : 'local';
    if (mode === 'remote' && !Object.keys(remote).length) throw new Error('Your main device hasn’t uploaded yet — open the site on the laptop, unlock, then try again.');
    const out = merge(await localMap(), remote, base || {}, Date.now(), mode);

    // 1) bring changes in
    applying = true;
    const changed = Object.keys(out.local), vault: Record<string, unknown> = {};
    for (const k of changed) {
      const v = out.local[k];
      if (k.startsWith('v|')) vault[k.slice(2)] = v == null ? undefined : JSON.parse(v);
      else if (k.startsWith('p|')) {
        const id = k.slice(2); photosTouched = true;
        if (v == null) { await delPhoto(id); continue; }
        const m = JSON.parse(v) as { at: string; caption: string; kind: string }, have = await getPhoto(id);
        if (have) { await putPhoto({ ...have, at: m.at, caption: m.caption || undefined, kind: (m.kind || undefined) as PhotoRec['kind'] }); continue; }
        const f = await readFile(c, `m/${id}.json`);
        if (!f || f === 'same') continue; // not uploaded yet — next round
        const dataUrl = await unseal(key, JSON.parse(f.text));
        await putPhoto({ id, data: await api.seal(dataUrl), at: m.at, caption: m.caption || undefined, kind: (m.kind || undefined) as PhotoRec['kind'] });
      } else v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
    }
    if (Object.keys(vault).length) api.apply(vault);
    if (changed.includes('pref:settings')) dispatchEvent(new Event('ascent:prefs'));
    if (photosTouched) photoIdx = null;

    // 2) send changes out: new photos/videos first, then the data file
    if (out.pushed) {
      for (const [k, e] of Object.entries(out.remote)) {
        if (!k.startsWith('p|') || e.v == null || remote[k]?.v != null) continue;
        const rec = await getPhoto(k.slice(2)); if (!rec) continue;
        const body = JSON.stringify(await seal(key, await api.open(rec.data)));
        if (body.length > MEDIA_MAX) continue; // too big for GitHub — stays on this device
        await writeFile(c, `m/${rec.id}.json`, body);
      }
      const text = JSON.stringify({ app: 'ascent-sync', v: 2, salt: file.salt, ...(await seal(key, JSON.stringify({ keys: out.remote }))) } satisfies FileBody);
      cache.sha = await writeFile(c, DATA, text, cache.sha || undefined); cache.etag = ''; cache.body = JSON.parse(text);
      for (const [k, e] of Object.entries(out.remote)) if (k.startsWith('p|') && e.v == null && remote[k]?.v != null) deleteFile(c, `m/${k.slice(2)}.json`);
    }
    localStorage.setItem('sync:base', JSON.stringify(out.base)); localStorage.removeItem('sync:first');
    if (changed.length) dispatchEvent(new CustomEvent('ascent:goals-synced', { detail: { keys: changed } }));
    if (photosTouched) dispatchEvent(new Event('ascent:vault-synced'));
    status({ kind: 'ok', at: Date.now() });
  } catch (e) {
    if (e instanceof GhErr && e.code === 409) { again = true; cache.etag = ''; }
    else status({ kind: 'err', msg: e instanceof Error ? (e.name === 'OperationError' ? 'Wrong sync passphrase on this device.' : e.message) : 'Sync failed.', at: state.at });
  } finally {
    setTimeout(() => { applying = false; }, 50);
    busy = false;
    if (again) { again = false; setTimeout(syncNow, 400); }
  }
}
const soon = (ms = 2000) => { if (applying) return; clearTimeout(timer); timer = window.setTimeout(syncNow, ms); };

// ---------- turn on / off ----------
async function turnOn(token: string, pass: string, role: 'main' | 'copy', repoName: string) {
  if (!api) throw new Error('Unlock Sādhana first.');
  token = token.trim(); repoName = (repoName.trim() || 'ascent-sync').replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
  if (!token) throw new Error('Paste the GitHub token.');
  if (pass.length < 6) throw new Error('Sync passphrase: at least 6 characters.');
  let repo = repoName;
  if (!repo.includes('/')) { const me = await gh(token, '/user'); repo = `${(me.data as { login: string }).login}/${repoName}`; }
  const info = await gh(token, `/repos/${repo}`);
  if (info.r.status === 404) throw new Error(`Repo “${repo}” not found — create it first (step 1), and pick it in the token’s repository access.`);
  if ((info.data as { private?: boolean }).private === false) throw new Error(`“${repo}” is PUBLIC. Make it private first (repo Settings → Danger zone → Change visibility).`);
  await ensureBranch({ token, repo });
  const cur = await readFile({ token, repo }, DATA);
  if ((!cur || cur === 'same') && role === 'copy') throw new Error('No sync found yet. Turn it on on your laptop (main device) first, then here.');
  let salt: string, key: Uint8Array;
  if (cur && cur !== 'same') {
    const file = JSON.parse(cur.text) as FileBody;
    salt = file.salt; key = await deriveKey(pass, unb64(salt));
    if (file.ct) { try { await unseal(key, { iv: file.iv!, ct: file.ct }); } catch { throw new Error('This passphrase doesn’t match the one used on your other device.'); } }
    cache = { etag: cur.etag, sha: cur.sha, body: file };
  } else {
    const s = crypto.getRandomValues(new Uint8Array(16)); salt = b64(s); key = await deriveKey(pass, s);
    const body: FileBody = { app: 'ascent-sync', v: 2, salt };
    const sha = await writeFile({ token, repo, key: '', salt, on: '' }, DATA, JSON.stringify(body));
    cache = { etag: '', sha, body };
  }
  localStorage.removeItem('sync:base');
  localStorage.setItem('sync:first', role === 'main' ? 'local' : 'remote'); // main replaces the cloud · copy takes it exactly
  api.set('sync:cfg', { token, repo, key: b64(key), salt, on: new Date().toISOString() } satisfies Cfg);
  await syncNow();
}
function turnOff() { cache = { etag: '', sha: '', body: null }; api?.set('sync:cfg', null); localStorage.removeItem('sync:base'); localStorage.removeItem('sync:first'); status({ kind: 'off' }); }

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
      <p class="sd-note small">Habits, diet, gym, body scans, Rahasya (wishes, photos, videos), Daily Log drafts and DSA — both ways, encrypted, through your private repo <b>${c.repo.replace(/</g, '')}</b>. Changes show up on the other device within ~20 s while it’s open.</p>`;
    else if (!root.querySelector('form')) root.innerHTML = `<form class="sync-form" data-sync-form autocomplete="off">
      <p class="sd-note">Everything private — habits, diet, gym, Rahasya — the same on your laptop and phone. Do this once on <b>each</b> device: <b>laptop first</b>.</p>
      <ol class="sync-steps">
        <li><b>Make a private repo</b> named <code>ascent-sync</code>: <a href="https://github.com/new?name=ascent-sync&amp;visibility=private&amp;description=Ascent%20sync%20(encrypted)" target="_blank" rel="noopener">open GitHub ↗</a> → keep it <b>Private</b> → Create repository. (Laptop only — skip on the phone.)</li>
        <li><b>Make a token</b>: <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">open GitHub ↗</a> → name it, set Expiration → Repository access: <b>Only select repositories → ascent-sync</b> → Permissions → <b>Contents: Read and write</b> → Generate → copy it. Keep it somewhere safe — you need it on the phone too.</li>
        <li>Paste it below and pick a <b>sync passphrase</b> (same on both devices).</li>
      </ol>
      <label class="sync-f sd-in"><span>GitHub token</span><input name="token" type="text" class="sync-secret" autocomplete="off" data-lpignore="true" data-1p-ignore spellcheck="false" autocapitalize="off" placeholder="github_pat_…" data-nosmart></label>
      <label class="sync-f sd-in"><span>Sync passphrase</span><input name="pass" type="text" class="sync-secret" autocomplete="off" data-lpignore="true" data-1p-ignore spellcheck="false" autocapitalize="off" placeholder="Same on every device" data-nosmart></label>
      <label class="sync-f sd-in"><span>Repo name</span><input name="repo" type="text" value="ascent-sync" autocomplete="off" spellcheck="false" data-nosmart></label>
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
  if (role === 'copy' && !confirm('This device will be replaced by your laptop’s data (habits, diet, gym, Rahasya with photos & videos). Continue?')) { btn.disabled = false; btn.textContent = 'Turn on sync'; return; }
  try { await turnOn(String(fd.get('token') || ''), String(fd.get('pass') || ''), role, String(fd.get('repo') || '')); f.remove(); paint(); }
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
addEventListener('ascent:photos-changed', () => { photoIdx = null; if (api && cfg()) soon(); }); // Rahasya photo / video added or removed
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && api && cfg() && Date.now() - lastRun > 15_000) syncNow(); });
addEventListener('online', () => { if (api && cfg()) syncNow(); });
setInterval(() => { if (document.visibilityState === 'visible' && api && cfg()) { if (Date.now() - lastRun > 18_000) syncNow(); else paint(); } }, 20_000);
