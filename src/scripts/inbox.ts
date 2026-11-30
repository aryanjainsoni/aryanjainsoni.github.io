// INSIGHTS → INBOX (owner only, inside the unlocked Insights page). Help messages from visitors: read, reply (lands in
// their "My messages" + optional email via your own mail app), mark solved, delete. Needs the inbox key on this device
// (localStorage ascent:help-key); first time: "Create inbox key" → run the one line it shows in Supabase → SQL Editor.
import { KINDS, type Thread, rpc, helpReady, ownerKey, OKEY, newSecret, clearOwnerCache, ago, esc } from '../lib/help';

let filter: 'all' | 'unread' | 'open' | 'done' = 'all';
let openId = '';
let list: Thread[] = [];

export function initInbox(el: HTMLElement) {
  const seen = () => { clearOwnerCache(); dispatchEvent(new Event('ascent:help-seen')); };

  function setup(msg = '') {
    if (!helpReady()) { el.innerHTML = `<h2>Inbox</h2><p class="fine">Help messages aren’t connected yet — finish the Supabase setup (AI_HANDOFF → Help setup), then this fills in.</p>`; return; }
    el.innerHTML = `<h2>Inbox <small>one-time setup on this device</small></h2>${msg ? `<p class="yempty warn">${esc(msg)}</p>` : ''}
      <p class="fine">Your inbox key unlocks the messages. Keep it private — it stays only on your devices.</p>
      <div class="ybar"><button type="button" class="ybtn primary" data-ib-new>Create inbox key</button></div>
      <form class="tok" data-ib-paste><input type="password" placeholder="…or paste your key (from your other device)" autocomplete="off" aria-label="Inbox key" required minlength="24" /><button class="ybtn">Use key</button></form>
      <div data-ib-sql hidden></div>`;
    el.querySelector('[data-ib-new]')!.addEventListener('click', () => {
      const k = newSecret(); localStorage.setItem(OKEY, k);
      const sql = el.querySelector<HTMLElement>('[data-ib-sql]')!; sql.hidden = false;
      sql.innerHTML = `<p class="fine"><b>Last step:</b> open Supabase → <b>SQL Editor</b> → paste this line → <b>Run</b>. Then press “Done”.</p>
        <pre class="ib-sql">select help_set_owner('${k}');</pre>
        <div class="ybar"><button type="button" class="ybtn" data-ib-copy>Copy line</button><button type="button" class="ybtn primary" data-ib-done>Done</button></div>
        <p class="fine">For your phone: open Insights there → paste the same key (copy it now: <button type="button" class="linkbtn" data-ib-copykey>copy key</button>).</p>`;
      sql.querySelector('[data-ib-copy]')!.addEventListener('click', () => navigator.clipboard?.writeText(`select help_set_owner('${k}');`));
      sql.querySelector('[data-ib-copykey]')!.addEventListener('click', () => navigator.clipboard?.writeText(k));
      sql.querySelector('[data-ib-done]')!.addEventListener('click', load);
    });
    el.querySelector<HTMLFormElement>('[data-ib-paste]')!.addEventListener('submit', (e) => {
      e.preventDefault(); const v = (e.target as HTMLFormElement).querySelector('input')!.value.trim(); if (v) { localStorage.setItem(OKEY, v); load(); }
    });
  }

  async function load() {
    const k = ownerKey();
    if (!k || !helpReady()) return setup();
    el.innerHTML = '<h2>Inbox</h2><p class="yempty">Loading…</p>';
    try { list = await rpc<Thread[]>('help_inbox', { p_key: k }); }
    catch (e) { return setup(/not allowed/.test((e as Error).message) ? 'This key isn’t accepted yet — run the SQL line in Supabase, or paste the right key.' : `Couldn’t load: ${(e as Error).message}`); }
    render();
  }

  function render() {
    const unread = list.reduce((a, t) => a + (t.unread ? 1 : 0), 0);
    const shown = list.filter((t) => filter === 'all' || (filter === 'unread' ? t.unread > 0 : t.status === filter));
    const chip = (f: typeof filter, l: string) => `<button type="button" class="ib-f" aria-pressed="${filter === f}" data-f="${f}">${l}</button>`;
    el.innerHTML = `<div class="ib-head"><h2 id="inbox-h">Inbox <small>${list.length} conversation${list.length === 1 ? '' : 's'}${unread ? ` · <b class="ib-new">${unread} new</b>` : ''}</small></h2>
      <div class="ib-fs">${chip('all', 'All')}${chip('unread', 'Unread')}${chip('open', 'Open')}${chip('done', 'Solved')}<button type="button" class="ib-f" data-ib-reload aria-label="Refresh">↻</button><button type="button" class="ib-f" data-ib-phone>📱 Use on phone</button></div></div>
      <div class="ib-phone" data-ib-phonebox hidden><p class="fine"><b>Open the inbox on your phone too:</b> copy this key → send it to your phone (AirDrop / Notes) → on the phone open Insights → unlock → Inbox → <i>paste your key</i> → Use key. Keep it private.</p>
        <div class="ybar"><code class="ib-key">${ownerKey().slice(0, 6)}••••••••••••${ownerKey().slice(-4)}</code><button type="button" class="ybtn primary" data-ib-copyk>Copy key</button><button type="button" class="ybtn" data-ib-forget>Remove from this device</button></div></div>
      ${shown.length ? `<ul class="ib-list">${shown.map(row).join('')}</ul>` : `<p class="yempty">${list.length ? 'Nothing here.' : 'No messages yet. When someone writes from ☰ → Help, it shows up here and pings your phone.'}</p>`}`;
  }

  const row = (t: Thread) => {
    const last = t.messages[t.messages.length - 1], first = t.messages[0];
    const isOpen = t.id === openId;
    const meta = t.meta && Object.keys(t.meta).length ? `<dl class="ib-meta">${Object.entries(t.meta).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(String(v))}</dd>`).join('')}</dl>` : '';
    const mail = t.email ? `mailto:${encodeURIComponent(t.email)}?subject=${encodeURIComponent(`Re: your ${KINDS[t.kind].label.toLowerCase()} on Ascent`)}&body=${encodeURIComponent(`Hi ${t.name || ''},\n\n\n\n— Aryan\n\n> ${(first?.body || '').slice(0, 500).replace(/\n/g, '\n> ')}`)}` : '';
    return `<li class="ib-row${t.unread ? ' unread' : ''}${isOpen ? ' open' : ''}" data-id="${t.id}">
      <button type="button" class="ib-sum" aria-expanded="${isOpen}">
        <span class="ib-k">${KINDS[t.kind].icon}</span>
        <span class="ib-t"><b>${esc(t.name || 'Someone')}</b> · ${KINDS[t.kind].label}${t.status === 'done' ? ' · <i>solved</i>' : ''}<span>${esc((last?.from === 'owner' ? 'You: ' : '') + (last?.body || '')).slice(0, 140)}</span></span>
        <span class="ib-a">${ago(t.updated)}${t.unread ? `<b>${t.unread}</b>` : ''}</span>
      </button>
      ${isOpen ? `<div class="ib-body">
        ${t.email ? `<p class="fine">✉ ${esc(t.email)}</p>` : '<p class="fine">No email left — your reply shows in their “My messages” next time they visit.</p>'}
        ${meta}
        <div class="ib-chat">${t.messages.map((m) => `<div class="hp-bub ${m.from === 'owner' ? 'user' : 'owner'}"><p>${esc(m.body).replace(/\n/g, '<br>')}</p><time>${m.from === 'owner' ? 'You' : esc(t.name || 'Them')} · ${ago(m.at)}</time></div>`).join('')}</div>
        <form class="ib-rep"><textarea rows="3" maxlength="3000" placeholder="Reply — it appears in their Help → My messages" required></textarea>
          <div class="ybar"><button class="ybtn primary">Send reply</button>${mail ? `<a class="ybtn" href="${mail}">Reply by email ↗</a>` : ''}
          <button type="button" class="ybtn" data-act="${t.status === 'done' ? 'open' : 'done'}">${t.status === 'done' ? 'Reopen' : '✓ Mark solved'}</button>
          <button type="button" class="ybtn danger" data-act="delete">Delete</button></div></form>
      </div>` : ''}</li>`;
  };

  el.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement, k = ownerKey();
    const f = t.closest<HTMLElement>('[data-f]'); if (f) { filter = f.dataset.f as typeof filter; return render(); }
    if (t.closest('[data-ib-reload]')) return load();
    if (t.closest('[data-ib-phone]')) { const b = el.querySelector<HTMLElement>('[data-ib-phonebox]'); if (b) b.hidden = !b.hidden; return; }
    if (t.closest('[data-ib-copyk]')) { const b = t.closest<HTMLButtonElement>('button')!; navigator.clipboard?.writeText(ownerKey()).then(() => { b.textContent = 'Copied ✓'; setTimeout(() => (b.textContent = 'Copy key'), 2000); }); return; }
    if (t.closest('[data-ib-forget]')) { if (confirm('Remove the inbox key from this device? You can paste it again any time.')) { localStorage.removeItem(OKEY); seen(); setup(); } return; }
    const li = t.closest<HTMLElement>('.ib-row'); if (!li) return;
    const id = li.dataset.id!, th = list.find((x) => x.id === id)!;
    if (t.closest('.ib-sum')) {
      openId = openId === id ? '' : id; render();
      if (openId && th.unread) { th.unread = 0; rpc('help_mark', { p_key: k, p_thread: id, p_action: 'read' }).then(seen).catch(() => {}); }
      return;
    }
    const act = t.closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act) {
      if (act === 'delete' && !confirm('Delete this conversation for good? It can’t be undone.')) return;
      await rpc('help_mark', { p_key: k, p_thread: id, p_action: act });
      if (act === 'delete') { list = list.filter((x) => x.id !== id); openId = ''; } else th.status = act === 'done' ? 'done' : 'open';
      seen(); render();
    }
  });
  el.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement, li = form.closest<HTMLElement>('.ib-row')!, ta = form.querySelector('textarea')!;
    if (!ta.value.trim()) return;
    const b = form.querySelector<HTMLButtonElement>('button:not([type=button])')!; b.disabled = true; b.textContent = 'Sending…';
    try { await rpc('help_reply', { p_key: ownerKey(), p_thread: li.dataset.id, p_body: ta.value.trim() }); seen(); await load(); }
    catch (err) { b.disabled = false; b.textContent = 'Send reply'; alert(`Couldn’t send: ${(err as Error).message}`); }
  });

  load();
}
