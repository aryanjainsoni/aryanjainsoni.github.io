// HELP drawer: quick answers (searchable) → message Aryan (Bug · Help · Idea · Connect) → replies under "My messages".
// Storage + alerts: Supabase (src/lib/help.ts, supabase/help.sql). Draft autosaves (tools:help-draft). Spam: hidden
// trap field + "too fast" check + limits in the database. Visitors with unread replies see a dot on ☰ and on Help.
import { KINDS, type Kind, type Thread, send, loadMine, myUnread, helpReady, mine, ago, esc } from '../lib/help';

const box = document.getElementById('help');
if (box) {
  const q = <T extends Element = HTMLElement>(s: string) => box.querySelector<T>(s as string) as unknown as T;
  const scrim = document.querySelector<HTMLElement>('.sd-scrim[data-help-close]')!;
  const form = q<HTMLFormElement>('[data-hp-form]'), body = q<HTMLTextAreaElement>('[data-hp-body]');
  const msg = q('[data-hp-msg]'), done = q('[data-hp-done]');
  const DKEY = 'tools:help-draft';
  let lastFocus: HTMLElement | null = null, openedAt = 0;

  const HINT: Record<Kind, [string, string]> = {
    bug: ['What broke? Tell me what you tapped and what happened instead.', 'e.g. On Routine Builder, “Download PDF” does nothing on my phone…'],
    help: ['Stuck somewhere? Ask anything about the site or the tools.', 'e.g. How do I move my routine to my new phone?'],
    idea: ['A tool or feature you wish existed? I read every one.', 'e.g. A Pomodoro timer inside Khazānā would be great…'],
    connect: ['Want to collaborate, hire, or just say hi? Add your email so I can reply.', 'Hi Aryan, I saw your … and wanted to…'],
  };
  const kind = () => ((form.querySelector<HTMLInputElement>('input[name=kind]:checked')?.value) || 'help') as Kind;
  const setHint = () => { const [h, p] = HINT[kind()]; q('[data-hp-hint]').textContent = h; body.placeholder = p; };

  // page + device details (shown to the visitor before sending)
  const meta = () => {
    const ua = navigator.userAgent;
    const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Other';
    const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Other';
    return { page: location.pathname + location.search, device: `${os} · ${br}`, screen: `${innerWidth}×${innerHeight}`,
      theme: document.documentElement.dataset.theme || 'dark', app: matchMedia('(display-mode: standalone)').matches ? 'installed app' : 'browser',
      time: new Date().toLocaleString('en-IN'), lang: navigator.language };
  };

  // draft
  const saveDraft = () => { try { const f = new FormData(form); localStorage.setItem(DKEY, JSON.stringify({ kind: kind(), body: body.value, name: f.get('name'), email: f.get('email') })); } catch { /* full */ } };
  const loadDraft = () => {
    try {
      const d = JSON.parse(localStorage.getItem(DKEY) || 'null'); if (!d) return;
      body.value = d.body || ''; (form.elements.namedItem('name') as HTMLInputElement).value = d.name || ''; (form.elements.namedItem('email') as HTMLInputElement).value = d.email || '';
      const r = form.querySelector<HTMLInputElement>(`input[name=kind][value="${d.kind}"]`); if (r) r.checked = true;
    } catch { /* ignore */ }
  };
  const counter = () => { q('[data-hp-count]').textContent = `${body.value.length} / 3000`; };

  // tabs
  const tab = (t: 'ask' | 'mine') => {
    box.querySelectorAll<HTMLElement>('[role=tab][data-hp-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.hpTab === t)));
    box.querySelectorAll<HTMLElement>('[data-hp-view]').forEach((v) => (v.hidden = v.dataset.hpView !== t));
    if (t === 'mine') renderMine();
  };

  // My messages
  async function renderMine() {
    const el = q('[data-hp-mine]');
    if (!mine().length) { el.innerHTML = '<p class="hp-empty">No messages yet. When you send one, it and my reply show up here — on this browser.</p>'; return; }
    el.innerHTML = '<p class="hp-empty">Loading…</p>';
    let list: Thread[] = [];
    try { list = await loadMine(true); } catch (e) { el.innerHTML = `<p class="hp-empty">Couldn’t load your messages (${esc((e as Error).message)}). Try again in a bit.</p>`; return; }
    try { sessionStorage.setItem('help:u', JSON.stringify({ t: Date.now(), n: 0 })); } catch { /* ignore */ }
    badge(0);
    list.sort((a, b) => b.updated.localeCompare(a.updated));
    el.innerHTML = list.map((t) => `<article class="hp-th" data-id="${t.id}">
      <header><span>${KINDS[t.kind].icon} ${KINDS[t.kind].label}</span><span class="hp-st ${t.status}">${t.status === 'done' ? 'Solved' : t.messages.some((m) => m.from === 'owner') ? 'Replied' : 'Waiting for reply'}</span></header>
      ${t.messages.map((m) => `<div class="hp-bub ${m.from}"><p>${esc(m.body).replace(/\n/g, '<br>')}</p><time>${m.from === 'owner' ? 'Aryan · ' : 'You · '}${ago(m.at)}</time></div>`).join('')}
      <form class="hp-rep"><input name="r" maxlength="3000" placeholder="Write a reply…" aria-label="Reply" required /><button class="ybtn">Send</button></form>
    </article>`).join('') || '<p class="hp-empty">No messages found on this browser.</p>';
  }
  q('[data-hp-mine]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target as HTMLFormElement, th = f.closest<HTMLElement>('.hp-th')!, inp = f.elements.namedItem('r') as HTMLInputElement;
    const own = mine().find((t) => t.id === th.dataset.id); if (!own || !inp.value.trim()) return;
    f.querySelector('button')!.disabled = true;
    try { await send({ thread: own.id, kind: own.kind, body: inp.value.trim() }); renderMine(); }
    catch (err) { f.insertAdjacentHTML('afterend', `<p class="hp-msg err">${esc((err as Error).message)}</p>`); f.querySelector('button')!.disabled = false; }
  });

  // send
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(form), text = body.value.trim();
    msg.className = 'hp-msg';
    if (text.length < 2) { msg.textContent = 'Write a few words first.'; msg.classList.add('err'); body.focus(); return; }
    const email = String(f.get('email') || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'That email doesn’t look right — fix it or leave it empty.'; msg.classList.add('err'); return; }
    if (f.get('website') || Date.now() - openedAt < 2500) { msg.textContent = 'Sent ✓'; return; } // bots: pretend it worked
    if (!helpReady()) { msg.textContent = 'Messaging opens very soon — please try again in a day or two.'; msg.classList.add('err'); return; }
    const btn = q<HTMLButtonElement>('[data-hp-submit]'); btn.disabled = true; btn.textContent = 'Sending…';
    try {
      await send({ kind: kind(), name: String(f.get('name') || '').trim(), email, body: text, meta: f.get('meta') ? meta() : undefined });
      localStorage.removeItem(DKEY);
      q('[data-hp-mailnote]').hidden = !email;
      form.hidden = true; done.hidden = false; form.reset(); setHint(); counter(); done.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (err) {
      msg.textContent = `Couldn’t send: ${(err as Error).message}. Your message is saved — try again.`; msg.classList.add('err');
    } finally { btn.disabled = false; btn.textContent = 'Send'; }
  });
  q('[data-hp-again]').addEventListener('click', () => { done.hidden = true; form.hidden = false; body.focus(); });
  form.addEventListener('input', () => { counter(); saveDraft(); });
  form.addEventListener('change', (e) => { if ((e.target as HTMLInputElement).name === 'kind') setHint(); saveDraft(); });
  q('[data-hp-see]').addEventListener('click', () => { const v = q('[data-hp-metav]'); v.hidden = !v.hidden; v.textContent = Object.entries(meta()).map(([k, x]) => `${k}: ${x}`).join('\n'); });

  // quick answers search
  q<HTMLInputElement>('[data-hp-search]').addEventListener('input', (e) => {
    const s = (e.target as HTMLInputElement).value.trim().toLowerCase();
    let any = false;
    box.querySelectorAll<HTMLDetailsElement>('[data-hp-faq] details').forEach((d) => { const hit = !s || d.textContent!.toLowerCase().includes(s); d.hidden = !hit; if (hit) any = true; d.open = !!s && hit; });
    q('[data-hp-none]').hidden = any;
  });

  // open / close
  const open = (t: 'ask' | 'mine' = 'ask') => {
    document.querySelectorAll<HTMLElement>('.sd.in [data-sd-close], .sd.in [data-cal-close]').forEach((x) => x.click());
    lastFocus = document.activeElement as HTMLElement; openedAt = Date.now();
    loadDraft(); setHint(); counter(); tab(t);
    box.hidden = false; scrim.hidden = false;
    requestAnimationFrame(() => { box.classList.add('in'); scrim.classList.add('in'); });
    document.documentElement.classList.add('sd-open');
    q<HTMLElement>('.sd-x').focus();
  };
  const close = () => {
    box.classList.remove('in'); scrim.classList.remove('in'); document.documentElement.classList.remove('sd-open');
    setTimeout(() => { box.hidden = true; scrim.hidden = true; }, 260); lastFocus?.focus();
  };
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-help-open]')) { e.preventDefault(); document.getElementById('mnav')?.setAttribute('hidden', ''); open(myUnreadN ? 'mine' : 'ask'); }
    else if (t.closest('[data-help-close]')) close();
    else if (t.closest('[data-hp-tab]')) tab((t.closest<HTMLElement>('[data-hp-tab]')!.dataset.hpTab as 'ask' | 'mine'));
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) { e.preventDefault(); close(); } });
  if (location.hash === '#help') open();

  // visitor: unread replies → dot on ☰ + count on Help
  let myUnreadN = 0;
  const badge = (n: number) => {
    myUnreadN = n;
    document.querySelectorAll<HTMLElement>('[data-help-badge]').forEach((b) => { b.textContent = String(n); b.hidden = !n; });
    const dot = document.querySelector<HTMLElement>('#menu-open .menu-dot');
    if (dot && n) { dot.hidden = false; dot.classList.add('help'); }
  };
  myUnread().then(badge).catch(() => { /* offline */ });
}
