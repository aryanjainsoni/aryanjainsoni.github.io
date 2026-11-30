// HELP messages (Bug · Help · Idea · Connect) — stored in Supabase (free). Database + security: supabase/help.sql.
// The browser only ever calls the safe functions there (rpc/help_*); the public key below can't read the tables.
// Visitors: each conversation = { id, secret } kept in THEIR browser (localStorage tools:help-threads) — no login.
// Owner: the inbox key lives only on Aryan's devices (localStorage ascent:help-key), set once in Insights → Inbox.

// Filled in once Supabase is set up (Project Settings → API). Both are public by design (safe in the site's code).
export const SB_URL = 'https://mpmsdzscuhsggzqrkvxn.supabase.co';
export const SB_KEY = 'sb_publishable_qlZ3XXTz5nrh3z_cnpWhFw_QBMDaE5S';
export const helpReady = () => !!(SB_URL && SB_KEY);

export type Kind = 'bug' | 'help' | 'idea' | 'connect';
export type Msg = { from: 'user' | 'owner'; body: string; at: string };
export type Thread = { id: string; kind: Kind; status: 'open' | 'done'; unread: number; updated: string; messages: Msg[];
  name?: string | null; email?: string | null; meta?: Record<string, string>; created?: string };

export const KINDS: Record<Kind, { icon: string; label: string }> = {
  bug: { icon: '🐞', label: 'Bug' }, help: { icon: '❓', label: 'Help' }, idea: { icon: '💡', label: 'Idea' }, connect: { icon: '🤝', label: 'Connect' },
};

export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (!helpReady()) throw new Error('Help messages are not set up yet');
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if (!r.ok) {
    let m = `${r.status}`;
    try { const j = await r.json(); m = j.message || j.hint || m; } catch { /* not json */ }
    throw new Error(m);
  }
  const txt = await r.text();
  return (txt ? JSON.parse(txt) : null) as T;
}

// ---- visitor's own conversations (this browser only) ----
const TKEY = 'tools:help-threads';
type Mine = { id: string; secret: string; kind: Kind; at: number };
export const mine = (): Mine[] => { try { return JSON.parse(localStorage.getItem(TKEY) || '[]'); } catch { return []; } };
const saveMine = (l: Mine[]) => { try { localStorage.setItem(TKEY, JSON.stringify(l.slice(-20))); } catch { /* full */ } };
export const newSecret = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return [...a].map((b) => b.toString(16).padStart(2, '0')).join(''); };

export async function send(o: { thread?: string; kind: Kind; name?: string; email?: string; body: string; meta?: Record<string, string> }) {
  const list = mine();
  const own = o.thread ? list.find((t) => t.id === o.thread) : null;
  const secret = own?.secret || newSecret();
  const id = await rpc<string>('help_send', { p_thread: own?.id ?? null, p_secret: secret, p_kind: o.kind, p_name: o.name || null, p_email: o.email || null, p_body: o.body, p_meta: o.meta || {} });
  if (!own) { list.push({ id, secret, kind: o.kind, at: Date.now() }); saveMine(list); }
  return id;
}

export async function loadMine(mark = false): Promise<Thread[]> {
  const l = mine(); if (!l.length || !helpReady()) return [];
  return rpc<Thread[]>('help_mine', { p_ids: l.map((t) => t.id), p_secrets: l.map((t) => t.secret), p_mark: mark });
}

// unread replies for the visitor — cached 5 min per tab so page changes don't re-ask
export async function myUnread(): Promise<number> {
  if (!mine().length || !helpReady()) return 0;
  try { const c = JSON.parse(sessionStorage.getItem('help:u') || 'null'); if (c && Date.now() - c.t < 300000) return c.n; } catch { /* ignore */ }
  const n = (await loadMine()).reduce((a, t) => a + (t.unread || 0), 0);
  try { sessionStorage.setItem('help:u', JSON.stringify({ t: Date.now(), n })); } catch { /* ignore */ }
  return n;
}

// ---- owner ----
export const OKEY = 'ascent:help-key';
export const ownerKey = () => { try { return localStorage.getItem(OKEY) || ''; } catch { return ''; } };
export async function ownerUnread(): Promise<number | null> {
  const k = ownerKey(); if (!k || !helpReady()) return null;
  try { const c = JSON.parse(sessionStorage.getItem('help:o') || 'null'); if (c && Date.now() - c.t < 120000) return c.n; } catch { /* ignore */ }
  try { const n = await rpc<number>('help_unread', { p_key: k }); sessionStorage.setItem('help:o', JSON.stringify({ t: Date.now(), n })); return n; } catch { return null; }
}
export const clearOwnerCache = () => { try { sessionStorage.removeItem('help:o'); } catch { /* ignore */ } };

export const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
