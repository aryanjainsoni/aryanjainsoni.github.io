-- ASCENT · LIVE LEETCODE — the site shows solved counts + the submissions calendar within ~2 minutes of solving,
-- instead of waiting for the nightly rebuild. Run ONCE in Supabase → SQL Editor (after help.sql). Safe to run again.
--
-- Browsers can't call LeetCode directly (it blocks other websites), so the database asks LeetCode for us (pg_net),
-- keeps the last answer in lc_cache, and refreshes it at most every 2 minutes, only when someone opens the site.
-- Public LeetCode profile data only (counts + calendar). Nothing private, nothing written by visitors.

create extension if not exists pg_net;

create table if not exists public.lc_cache (
  id int primary key default 1 check (id = 1),
  data jsonb,
  fetched_at timestamptz,
  req_id bigint,
  req_at timestamptz
);
insert into public.lc_cache (id) values (1) on conflict do nothing;
alter table public.lc_cache enable row level security;
revoke all on public.lc_cache from anon, authenticated;

create or replace function public.leetcode_live(p_user text default 'aryanjainsoni')
returns jsonb language plpgsql security definer set search_path = public
as $$
declare c public.lc_cache; r record; j jsonb;
  q text := 'query($u: String!, $y: Int) { matchedUser(username: $u) { submitStatsGlobal { acSubmissionNum { difficulty count } } userCalendar(year: $y) { submissionCalendar streak totalActiveDays } } }';
begin
  if p_user <> 'aryanjainsoni' then raise exception 'unknown user'; end if;
  select * into c from public.lc_cache where id = 1 for update;
  -- 1) a request is out → has LeetCode answered?
  if c.req_id is not null then
    select status_code, content into r from net._http_response where id = c.req_id;
    if found then
      begin
        j := r.content::jsonb;
        if r.status_code = 200 and j->'data'->'matchedUser' is not null then
          update public.lc_cache set data = j->'data'->'matchedUser', fetched_at = now(), req_id = null where id = 1;
        else
          update public.lc_cache set req_id = null where id = 1;
        end if;
      exception when others then
        update public.lc_cache set req_id = null where id = 1;
      end;
      select * into c from public.lc_cache where id = 1;
    end if;
  end if;
  -- 2) older than 2 minutes and nothing pending (or the last ask is stuck > 30 s) → ask again
  if (c.fetched_at is null or now() - c.fetched_at > interval '2 minutes') and (c.req_id is null or now() - c.req_at > interval '30 seconds') then
    begin
      update public.lc_cache set req_at = now(), req_id = net.http_post(
        url := 'https://leetcode.com/graphql',
        body := jsonb_build_object('query', q, 'variables', jsonb_build_object('u', p_user, 'y', extract(year from now() at time zone 'Asia/Kolkata')::int)),
        headers := '{"Content-Type":"application/json","Referer":"https://leetcode.com"}'::jsonb,
        timeout_milliseconds := 8000)
      where id = 1;
    exception when others then null;
    end;
  end if;
  select * into c from public.lc_cache where id = 1;
  return jsonb_build_object('data', c.data, 'fetched_at', c.fetched_at, 'pending', c.req_id is not null);
end $$;

revoke all on function public.leetcode_live(text) from public;
grant execute on function public.leetcode_live(text) to anon, authenticated;
