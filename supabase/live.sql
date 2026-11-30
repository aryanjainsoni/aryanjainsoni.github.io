-- ASCENT LIVE VISITS — every visit counts (not just "1 per phone per day" like GoatCounter), in real time.
-- Run ONCE in Supabase → SQL Editor, AFTER help.sql (it reuses the owner inbox key). Safe to run again.
--
--  visit     = someone opens the site (a new visit starts after 30 min without activity — the standard "session" rule)
--  page view = every page they open
--  people    = different browsers (a random id in their browser — no names, no IP, no cookies)
-- Aryan's own devices never send anything (same skip as GoatCounter). Only the owner key can read the numbers.

create table if not exists public.site_hits (
  id bigint generated always as identity primary key,
  vid text not null,          -- random browser id (people)
  sid text not null,          -- random visit id (visits)
  new_visit boolean not null default false,
  path text not null,
  device text,
  ref text,
  created_at timestamptz not null default now()
);
create index if not exists site_hits_time on public.site_hits(created_at desc);
create index if not exists site_hits_vid on public.site_hits(vid, created_at desc);
alter table public.site_hits enable row level security;
revoke all on public.site_hits from anon, authenticated;

-- called by the site on every page open
create or replace function public.track_hit(p_vid text, p_sid text, p_new boolean, p_path text, p_device text, p_ref text)
returns void language plpgsql security definer set search_path = public
as $$ begin
  if length(coalesce(p_vid, '')) not between 8 and 64 or length(coalesce(p_sid, '')) not between 8 and 64 then return; end if;
  -- flood guard: one browser can't log more than 120 page views in 10 minutes (stops refresh-spamming / bots)
  if (select count(*) from public.site_hits where vid = p_vid and created_at > now() - interval '10 minutes') >= 120 then return; end if;
  insert into public.site_hits (vid, sid, new_visit, path, device, ref)
    values (p_vid, p_sid, coalesce(p_new, false), left(coalesce(p_path, '/'), 200), left(p_device, 60), left(nullif(p_ref, ''), 120));
end $$;

-- owner: totals for today / 7 days / 30 days (India time) + the latest page views
create or replace function public.live_stats(p_key text) returns jsonb language plpgsql security definer set search_path = public
as $$
declare d0 timestamptz := date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  r jsonb;
begin
  if not public._help_is_owner(p_key) then raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'today', (select jsonb_build_object('visits', count(*) filter (where new_visit), 'views', count(*), 'people', count(distinct vid)) from public.site_hits where created_at >= d0),
    'week',  (select jsonb_build_object('visits', count(*) filter (where new_visit), 'views', count(*), 'people', count(distinct vid)) from public.site_hits where created_at >= d0 - interval '6 days'),
    'month', (select jsonb_build_object('visits', count(*) filter (where new_visit), 'views', count(*), 'people', count(distinct vid)) from public.site_hits where created_at >= d0 - interval '29 days'),
    'online', (select count(distinct vid) from public.site_hits where created_at > now() - interval '5 minutes'),
    'days', (select coalesce(jsonb_object_agg(d, n), '{}') from (select to_char(created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') d, count(*) filter (where new_visit) n
              from public.site_hits where created_at >= d0 - interval '29 days' group by 1) x),
    'recent', (select coalesce(jsonb_agg(jsonb_build_object('at', created_at, 'path', path, 'device', device, 'ref', ref, 'new', new_visit, 'who', left(vid, 6)) order by created_at desc), '[]')
              from (select * from public.site_hits order by created_at desc limit 25) y)
  ) into r;
  return r;
end $$;

-- owner: just today's visits (header badge)
create or replace function public.live_today(p_key text) returns int language plpgsql security definer set search_path = public
as $$ begin
  if not public._help_is_owner(p_key) then raise exception 'not allowed'; end if;
  return (select count(*) from public.site_hits where new_visit and created_at >= date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
end $$;

revoke all on function public.track_hit(text, text, boolean, text, text, text), public.live_stats(text), public.live_today(text) from public;
grant execute on function public.track_hit(text, text, boolean, text, text, text), public.live_stats(text), public.live_today(text) to anon, authenticated;
