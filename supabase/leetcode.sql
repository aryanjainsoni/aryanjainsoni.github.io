-- ASCENT · LIVE LEETCODE (v3) — solved counts, the submissions calendar AND today's solved problems (title, difficulty,
-- topics), within ~2 minutes of solving, instead of waiting for the nightly rebuild.
-- Run in Supabase → SQL Editor (after help.sql). Safe to run again — v2 added columns; v3 also returns 'solved' (every problem ever seen: number, title, topics, date) for /dsa/.
--
-- Browsers can't call LeetCode directly (it blocks other websites), so the database asks LeetCode for us (pg_net):
--   1) profile request  → counts + calendar + the last 20 accepted problems
--   2) question request → difficulty + topic tags for any of those problems we haven't seen yet (cached for good)
-- Refreshed at most every 2 minutes, only when someone opens the site. Public profile data only.

create extension if not exists pg_net;

create table if not exists public.lc_cache (
  id int primary key default 1 check (id = 1),
  data jsonb,
  fetched_at timestamptz,
  req_id bigint,
  req_at timestamptz
);
alter table public.lc_cache add column if not exists recent jsonb;
alter table public.lc_cache add column if not exists qreq_id bigint;
alter table public.lc_cache add column if not exists qreq_at timestamptz;
insert into public.lc_cache (id) values (1) on conflict do nothing;
alter table public.lc_cache enable row level security;
revoke all on public.lc_cache from anon, authenticated;

create table if not exists public.lc_q (
  slug text primary key,
  difficulty text,
  tags jsonb not null default '[]'
);
alter table public.lc_q add column if not exists num int;          -- v3: LeetCode number
alter table public.lc_q add column if not exists title text;
alter table public.lc_q add column if not exists solved_at timestamptz;
alter table public.lc_q enable row level security;
revoke all on public.lc_q from anon, authenticated;

create or replace function public.leetcode_live(p_user text default 'aryanjainsoni')
returns jsonb language plpgsql security definer set search_path = public
as $$
declare c public.lc_cache; r record; j jsonb; k text; missing text[]; q2 text;
  q text := 'query($u: String!, $y: Int) { matchedUser(username: $u) { submitStatsGlobal { acSubmissionNum { difficulty count } } userCalendar(year: $y) { submissionCalendar streak totalActiveDays } } recentAcSubmissionList(username: $u, limit: 20) { title titleSlug timestamp } }';
begin
  if p_user <> 'aryanjainsoni' then raise exception 'unknown user'; end if;
  select * into c from public.lc_cache where id = 1 for update;
  -- 1a) profile answer arrived?
  if c.req_id is not null then
    select status_code, content into r from net._http_response where id = c.req_id;
    if found then
      begin
        j := r.content::jsonb;
        if r.status_code = 200 and j->'data'->'matchedUser' is not null then
          update public.lc_cache set data = j->'data'->'matchedUser', recent = coalesce(j->'data'->'recentAcSubmissionList', '[]'::jsonb), fetched_at = now(), req_id = null where id = 1;
        else update public.lc_cache set req_id = null where id = 1; end if;
      exception when others then update public.lc_cache set req_id = null where id = 1; end;
    end if;
  end if;
  -- 1b) question-details answer arrived? → cache difficulty + tags per slug
  select * into c from public.lc_cache where id = 1;
  if c.qreq_id is not null then
    select status_code, content into r from net._http_response where id = c.qreq_id;
    if found then
      begin
        j := r.content::jsonb;
        if r.status_code = 200 and j->'data' is not null then
          for k in select jsonb_object_keys(j->'data') loop
            if j->'data'->k is not null and jsonb_typeof(j->'data'->k) = 'object' then
              insert into public.lc_q (slug, difficulty, tags, num, title)
              values (j->'data'->k->>'titleSlug', j->'data'->k->>'difficulty', coalesce((select jsonb_agg(t->>'name') from jsonb_array_elements(j->'data'->k->'topicTags') t), '[]'::jsonb),
                (j->'data'->k->>'questionFrontendId')::int, j->'data'->k->>'title')
              on conflict (slug) do update set difficulty = excluded.difficulty, tags = excluded.tags, num = excluded.num, title = excluded.title;
            end if;
          end loop;
        end if;
      exception when others then null; end;
      update public.lc_cache set qreq_id = null where id = 1;
    end if;
  end if;
  -- 2) profile older than 2 min and nothing pending → ask again
  select * into c from public.lc_cache where id = 1;
  if (c.fetched_at is null or now() - c.fetched_at > interval '2 minutes') and (c.req_id is null or now() - c.req_at > interval '30 seconds') then
    begin
      update public.lc_cache set req_at = now(), req_id = net.http_post(
        url := 'https://leetcode.com/graphql',
        body := jsonb_build_object('query', q, 'variables', jsonb_build_object('u', p_user, 'y', extract(year from now() at time zone 'Asia/Kolkata')::int)),
        headers := '{"Content-Type":"application/json","Referer":"https://leetcode.com"}'::jsonb, timeout_milliseconds := 8000)
      where id = 1;
    exception when others then null; end;
  end if;
  -- 3) any recent problem without details → one aliased request for all of them
  select * into c from public.lc_cache where id = 1;
  -- (v3: also remembers when each one was solved, and fills in the number / title of rows saved by v2)
  update public.lc_q q set solved_at = y.at
    from (select x->>'titleSlug' as slug, min(to_timestamp((x->>'timestamp')::bigint)) as at from jsonb_array_elements(coalesce(c.recent, '[]'::jsonb)) x group by 1) y
    where q.slug = y.slug and q.solved_at is null;
  select array_agg(s) into missing from (
    select distinct x->>'titleSlug' as s from jsonb_array_elements(coalesce(c.recent, '[]'::jsonb)) x
      where not exists (select 1 from public.lc_q where slug = x->>'titleSlug')
    union select slug from public.lc_q where num is null) m;
  if missing is not null and (c.qreq_id is null or now() - c.qreq_at > interval '30 seconds') then
    select 'query {' || string_agg(format('q%s: question(titleSlug: %s) { titleSlug questionFrontendId title difficulty topicTags { name } }', i, to_jsonb(s)::text), ' ') || '}'
      into q2 from unnest(missing[1:20]) with ordinality as u(s, i);
    begin
      update public.lc_cache set qreq_at = now(), qreq_id = net.http_post(
        url := 'https://leetcode.com/graphql', body := jsonb_build_object('query', q2),
        headers := '{"Content-Type":"application/json","Referer":"https://leetcode.com"}'::jsonb, timeout_milliseconds := 8000)
      where id = 1;
    exception when others then null; end;
  end if;
  select * into c from public.lc_cache where id = 1;
  return jsonb_build_object('data', c.data, 'fetched_at', c.fetched_at, 'pending', c.req_id is not null,
    'recent', (select coalesce(jsonb_agg(jsonb_build_object('title', x->>'title', 'slug', x->>'titleSlug', 'ts', (x->>'timestamp')::bigint,
               'difficulty', q.difficulty, 'tags', coalesce(q.tags, '[]'::jsonb))), '[]'::jsonb)
               from jsonb_array_elements(coalesce(c.recent, '[]'::jsonb)) x left join public.lc_q q on q.slug = x->>'titleSlug'),
    -- v3: every problem ever seen as solved (LeetCode itself only lists the last 20) → the DSA checklist ticks
    'solved', (select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'num', num, 'title', title, 'difficulty', difficulty, 'tags', tags,
               'ts', extract(epoch from solved_at)::bigint)), '[]'::jsonb) from public.lc_q));
end $$;

revoke all on function public.leetcode_live(text) from public;
grant execute on function public.leetcode_live(text) to anon, authenticated;
