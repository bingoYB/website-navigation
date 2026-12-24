-- First-party anonymous counters: one total per day, metric and fixed label.
-- No row describes a visit or a visitor. See handbook/privacy.md.

create table public.daily_counts (
  day date not null,
  metric text not null check (metric ~ '^[a-z_]{1,32}$'),
  label text not null check (length(label) between 1 and 100),
  total bigint not null default 0 check (total >= 0),
  primary key (day, metric, label)
);

alter table public.daily_counts enable row level security;
create policy "Admins read daily counts" on public.daily_counts
  for select to authenticated using ((select public.is_admin()));
-- The only way to write is count_events() below.
revoke all on public.daily_counts from anon, authenticated;
grant select on public.daily_counts to authenticated;

-- Called by utils/stats.ts with at most 20 events: [{ "m": metric, "l": label }].
-- Anything malformed or outside the whitelist is ignored without an error.
create function public.count_events(events jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today constant date := (now() at time zone 'Asia/Shanghai')::date;
  -- Distinct labels per day for each open-ended metric; the rest is 'other'.
  max_labels constant integer := 200;
  item record;
begin
  -- Two steps: the length of anything but an array raises an error.
  if events is null or jsonb_typeof(events) <> 'array' then
    return;
  end if;
  if jsonb_array_length(events) > 20 then
    return;
  end if;

  for item in
    select e.metric, e.label, e.open, count(*) as hits
    from (
      select
        r->>'m' as metric,
        r->>'l' as label,
        case r->>'m'
          when 'source' then r->>'l' ~ '^ref:[a-z0-9-]{2,24}$'
          when 'landing' then r->>'l' ~ '^/(nav|topics|articles|tools)/[a-z0-9-]{1,64}$'
          else false
        end as open
      from jsonb_array_elements(events) r
    ) e
    where e.open or case e.metric
      when 'visitor' then e.label in
        ('day', 'new', 'month', 'active', 'active_month', 'active_new')
      when 'source' then e.label in
        ('direct', 'google', 'bing', 'baidu', 'so', 'sogou', 'github', 'v2ex',
         'zhihu', 'juejin', 'social', 'ai', 'other')
      when 'landing' then e.label in
        ('/', '/me', '/about', '/start', '/promote', '/topics', '/articles', 'other')
      when 'page' then e.label in
        ('home', 'category', 'detail', 'topic', 'article', 'personal', 'about',
         'start', 'promote')
      when 'click' then e.label in
        ('home', 'category', 'detail', 'topic', 'article', 'personal', 'about',
         'start', 'promote')
      when 'search' then e.label in ('local', 'engine')
      when 'search_empty' then e.label = 'local'
      -- Placement ids of data/placements.ts.
      when 'ad_view' then e.label in
        ('home-hero', 'home-mid', 'category-top', 'category-inline', 'guide-end',
         'sidebar-foot', 'footer-text', 'topic-inline', 'topic-end',
         'article-inline', 'article-end')
      when 'ad_click' then e.label in
        ('home-hero', 'home-mid', 'category-top', 'category-inline', 'guide-end',
         'sidebar-foot', 'footer-text', 'topic-inline', 'topic-end',
         'article-inline', 'article-end')
      when 'action' then e.label in
        ('favorite_add', 'signup', 'submit_open', 'submit_done', 'install',
         'start_open', 'promote_open', 'promote_contact')
      else false
    end
    group by e.metric, e.label, e.open
    -- One lock order for all calls, so two of them cannot deadlock.
    order by e.metric, e.label
  loop
    if item.open
      and not exists (
        select 1 from public.daily_counts c
        where c.day = today and c.metric = item.metric and c.label = item.label
      )
      and (
        select count(*) from public.daily_counts c
        where c.day = today and c.metric = item.metric
          and (item.metric = 'landing' or c.label like 'ref:%')
      ) >= max_labels
    then
      item.label := 'other';
    end if;
    insert into public.daily_counts as c (day, metric, label, total)
    values (today, item.metric, item.label, item.hits)
    on conflict (day, metric, label) do update set total = c.total + excluded.total;
  end loop;
end;
$$;
revoke execute on function public.count_events(jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.count_events(jsonb) to anon, authenticated;

-- Rollback (deletes the collected totals; the site keeps working without it):
--   drop function public.count_events(jsonb);
--   drop table public.daily_counts;
