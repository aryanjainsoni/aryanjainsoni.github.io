-- ASCENT HELP — messages from visitors (Bug · Help · Idea · Connect) + Aryan's replies.
-- Run this ONCE in Supabase → SQL Editor (free plan). Safe to run again (it replaces the functions).
--
-- Security model
--  · The tables have Row Level Security ON and NO policies → the public (anon) key can't read or write them directly.
--  · Visitors and the owner only go through the functions below (SECURITY DEFINER), each checking a secret:
--      visitor  → their conversation's secret (random, made in their browser, stored here only as a SHA-256 hash)
--      owner    → the inbox key (stored here only as a SHA-256 hash; set with help_set_owner, which the public can't call)
--  · Phone alerts (ntfy + WhatsApp via CallMeBot) are sent from the database (pg_net), so their keys never reach the site.
--  · Limits: 3000 characters a message and 40 NEW conversations / hour overall (stops bots). No limit on messages inside a
--    conversation — a visitor and Aryan can chat back and forth as much as they like.

create extension if not exists pg_net;

create table if not exists public.help_threads (
  id uuid primary key default gen_random_uuid(),
  secret_hash text not null,
  kind text not null check (kind in ('bug', 'help', 'idea', 'connect')),
  name text,
  email text,
  meta jsonb not null default '{}',
  status text not null default 'open' check (status in ('open', 'done')),
  owner_unread int not null default 0,
  user_unread int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.help_messages (
  id bigint generated always as identity primary key,
  thread_id uuid not null references public.help_threads(id) on delete cascade,
  sender text not null check (sender in ('user', 'owner')),
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists help_messages_thread on public.help_messages(thread_id, created_at);
create table if not exists public.help_config (k text primary key, v text not null);

alter table public.help_threads enable row level security;
alter table public.help_messages enable row level security;
alter table public.help_config enable row level security;
revoke all on public.help_threads, public.help_messages, public.help_config from anon, authenticated;

create or replace function public._help_hash(p text) returns text language sql immutable
as $$ select encode(sha256(convert_to(coalesce(p, ''), 'UTF8')), 'hex') $$;

create or replace function public._help_cfg(p_k text) returns text language sql stable security definer set search_path = public
as $$ select v from public.help_config where k = p_k $$;

create or replace function public._help_is_owner(p_key text) returns boolean language sql stable security definer set search_path = public
as $$ select length(coalesce(p_key, '')) >= 24 and exists (select 1 from public.help_config where k = 'owner_hash' and v = public._help_hash(p_key)) $$;

-- ---------- phone alerts (runs inside the database; never blocks the message) ----------
create or replace function public._help_notify(p_thread uuid, p_body text) returns void language plpgsql security definer set search_path = public
as $$
declare t public.help_threads; topic text := public._help_cfg('ntfy_topic'); wa_phone text := public._help_cfg('wa_phone'); wa_key text := public._help_cfg('wa_apikey');
  label text; who text; msg text;
begin
  select * into t from public.help_threads where id = p_thread;
  label := case t.kind when 'bug' then '🐞 Bug' when 'help' then '❓ Help' when 'idea' then '💡 Idea' else '🤝 Connect' end;
  who := coalesce(nullif(t.name, ''), 'Someone');
  msg := left(p_body, 400);
  begin
    if topic is not null then
      perform net.http_post(url := 'https://ntfy.sh/', headers := '{"Content-Type":"application/json"}'::jsonb,
        body := jsonb_build_object('topic', topic, 'title', 'Ascent Help · ' || label || ' from ' || who, 'message', msg,
                                   'tags', jsonb_build_array('envelope'), 'click', 'https://aryanjainsoni.github.io/insights/#inbox'));
    end if;
    if wa_phone is not null and wa_key is not null then
      perform net.http_get(url := 'https://api.callmebot.com/whatsapp.php',
        params := jsonb_build_object('phone', wa_phone, 'apikey', wa_key,
                  'text', 'Ascent Help · ' || label || ' from ' || who || E'\n\n' || msg || E'\n\nReply: https://aryanjainsoni.github.io/insights/#inbox'));
    end if;
  exception when others then null; -- an alert failing must never lose the message
  end;
end $$;

-- ---------- visitor side ----------
-- New conversation (p_thread null) or a follow-up in an existing one. Returns the conversation id.
create or replace function public.help_send(p_thread uuid, p_secret text, p_kind text, p_name text, p_email text, p_body text, p_meta jsonb default '{}')
returns uuid language plpgsql security definer set search_path = public
as $$
declare tid uuid; body text := btrim(coalesce(p_body, ''));
begin
  if length(body) < 2 or length(body) > 3000 then raise exception 'Message must be 2–3000 characters'; end if;
  if length(coalesce(p_secret, '')) < 24 then raise exception 'bad secret'; end if;
  if p_thread is null then
    if (select count(*) from public.help_threads where created_at > now() - interval '1 hour') >= 40 then raise exception 'Too many messages right now — try again in a while'; end if;
    insert into public.help_threads (secret_hash, kind, name, email, meta, owner_unread)
      values (public._help_hash(p_secret), case when p_kind in ('bug', 'help', 'idea', 'connect') then p_kind else 'help' end,
              left(nullif(btrim(p_name), ''), 60), left(nullif(btrim(p_email), ''), 120),
              case when jsonb_typeof(p_meta) = 'object' and length(p_meta::text) < 2000 then p_meta else '{}'::jsonb end, 1)
      returning id into tid;
  else
    select id into tid from public.help_threads where id = p_thread and secret_hash = public._help_hash(p_secret);
    if tid is null then raise exception 'Conversation not found'; end if;
    update public.help_threads set owner_unread = owner_unread + 1, status = 'open', updated_at = now() where id = tid;
  end if;
  insert into public.help_messages (thread_id, sender, body) values (tid, 'user', body);
  perform public._help_notify(tid, body);
  return tid;
end $$;

-- A visitor's conversations: messages + unread replies. p_mark = true clears their unread count (they opened it).
create or replace function public.help_mine(p_ids uuid[], p_secrets text[], p_mark boolean default false)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare res jsonb := '[]'::jsonb; i int; t public.help_threads;
begin
  if coalesce(array_length(p_ids, 1), 0) > 20 then raise exception 'too many'; end if;
  for i in 1 .. coalesce(array_length(p_ids, 1), 0) loop
    select * into t from public.help_threads where id = p_ids[i] and secret_hash = public._help_hash(p_secrets[i]);
    continue when t.id is null;
    res := res || jsonb_build_object('id', t.id, 'kind', t.kind, 'status', t.status, 'unread', t.user_unread, 'updated', t.updated_at,
      'messages', (select coalesce(jsonb_agg(jsonb_build_object('from', m.sender, 'body', m.body, 'at', m.created_at) order by m.created_at), '[]') from public.help_messages m where m.thread_id = t.id));
    if p_mark then update public.help_threads set user_unread = 0 where id = t.id; end if;
  end loop;
  return res;
end $$;

-- ---------- owner side (needs the inbox key) ----------
create or replace function public.help_unread(p_key text) returns int language plpgsql security definer set search_path = public
as $$ begin
  if not public._help_is_owner(p_key) then raise exception 'not allowed'; end if;
  return (select coalesce(sum(owner_unread), 0) from public.help_threads);
end $$;

create or replace function public.help_inbox(p_key text) returns jsonb language plpgsql security definer set search_path = public
as $$ begin
  if not public._help_is_owner(p_key) then raise exception 'not allowed'; end if;
  return (select coalesce(jsonb_agg(x order by x->>'updated' desc), '[]') from (
    select jsonb_build_object('id', t.id, 'kind', t.kind, 'name', t.name, 'email', t.email, 'meta', t.meta, 'status', t.status,
      'unread', t.owner_unread, 'created', t.created_at, 'updated', t.updated_at,
      'messages', (select coalesce(jsonb_agg(jsonb_build_object('from', m.sender, 'body', m.body, 'at', m.created_at) order by m.created_at), '[]') from public.help_messages m where m.thread_id = t.id)) as x
    from public.help_threads t order by t.updated_at desc limit 200) s);
end $$;

create or replace function public.help_reply(p_key text, p_thread uuid, p_body text) returns void language plpgsql security definer set search_path = public
as $$ begin
  if not public._help_is_owner(p_key) then raise exception 'not allowed'; end if;
  if length(btrim(coalesce(p_body, ''))) < 1 then raise exception 'empty'; end if;
  insert into public.help_messages (thread_id, sender, body) values (p_thread, 'owner', left(btrim(p_body), 3000));
  update public.help_threads set user_unread = user_unread + 1, owner_unread = 0, updated_at = now() where id = p_thread;
end $$;

-- mark read (opened) / done / reopen / delete
create or replace function public.help_mark(p_key text, p_thread uuid, p_action text) returns void language plpgsql security definer set search_path = public
as $$ begin
  if not public._help_is_owner(p_key) then raise exception 'not allowed'; end if;
  if p_action = 'read' then update public.help_threads set owner_unread = 0 where id = p_thread;
  elsif p_action = 'done' then update public.help_threads set status = 'done', owner_unread = 0 where id = p_thread;
  elsif p_action = 'open' then update public.help_threads set status = 'open' where id = p_thread;
  elsif p_action = 'delete' then delete from public.help_threads where id = p_thread;
  end if;
end $$;

-- ---------- one-time setup (SQL Editor only — the public can't call these) ----------
create or replace function public.help_set_owner(p_key text) returns text language plpgsql security definer set search_path = public
as $$ begin
  if length(coalesce(p_key, '')) < 24 then raise exception 'key too short'; end if;
  insert into public.help_config values ('owner_hash', public._help_hash(p_key)) on conflict (k) do update set v = excluded.v;
  return 'inbox key saved';
end $$;
create or replace function public.help_set_alerts(p_ntfy_topic text, p_wa_phone text default null, p_wa_apikey text default null) returns text language plpgsql security definer set search_path = public
as $$ begin
  delete from public.help_config where k in ('ntfy_topic', 'wa_phone', 'wa_apikey');
  if nullif(p_ntfy_topic, '') is not null then insert into public.help_config values ('ntfy_topic', p_ntfy_topic); end if;
  if nullif(p_wa_phone, '') is not null then insert into public.help_config values ('wa_phone', p_wa_phone); end if;
  if nullif(p_wa_apikey, '') is not null then insert into public.help_config values ('wa_apikey', p_wa_apikey); end if;
  return 'alerts saved';
end $$;

-- who may call what
revoke all on function public._help_hash(text), public._help_cfg(text), public._help_is_owner(text), public._help_notify(uuid, text),
  public.help_set_owner(text), public.help_set_alerts(text, text, text) from public, anon, authenticated;
revoke all on function public.help_send(uuid, text, text, text, text, text, jsonb), public.help_mine(uuid[], text[], boolean),
  public.help_unread(text), public.help_inbox(text), public.help_reply(text, uuid, text), public.help_mark(text, uuid, text) from public;
grant execute on function public.help_send(uuid, text, text, text, text, text, jsonb), public.help_mine(uuid[], text[], boolean),
  public.help_unread(text), public.help_inbox(text), public.help_reply(text, uuid, text), public.help_mark(text, uuid, text) to anon, authenticated;
