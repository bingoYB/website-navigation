-- Per-user plan and private favorites with a plan-dependent quota.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  -- Raise this (for example together with plan = 'pro') to allow more favorites.
  favorite_limit integer not null default 30 check (favorite_limit between 0 and 10000),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "Users read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

create table public.favorites (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url text not null check (url ~ '^https?://' and length(url) <= 2048),
  name text not null check (length(trim(name)) between 1 and 100),
  description text not null default '' check (length(description) <= 300),
  icon text check (icon is null or length(icon) <= 2048),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, url)
);
create index favorites_user_sort_idx on public.favorites (user_id, sort_order);

alter table public.favorites enable row level security;
create policy "Users read their own favorites" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their own favorites" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users edit their own favorites" on public.favorites
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users remove their own favorites" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.favorites from anon, authenticated;
grant select, insert, update, delete on public.favorites to authenticated;

-- Enforced in the database so no client can exceed the quota.
create function public.enforce_favorite_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_items integer;
  used integer;
begin
  -- Serialize concurrent inserts for the same user so the count stays exact.
  perform pg_advisory_xact_lock(hashtextextended('favorites:' || new.user_id::text, 0));
  select coalesce((select p.favorite_limit from public.profiles p where p.id = new.user_id), 30)
    into max_items;
  select count(*) into used from public.favorites f where f.user_id = new.user_id;
  if used >= max_items then
    raise exception 'favorite_limit_reached'
      using errcode = 'P0001', detail = 'limit=' || max_items;
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_favorite_limit() from public, anon, authenticated;

create trigger favorites_enforce_limit
before insert on public.favorites
for each row execute function public.enforce_favorite_limit();

-- Replace the caller's whole list in one transaction; array order becomes sort_order.
create function public.set_favorites(items jsonb)
returns setof public.favorites
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  max_items integer;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if items is null or jsonb_typeof(items) <> 'array' then
    raise exception 'invalid_items' using errcode = '22023';
  end if;
  select coalesce((select p.favorite_limit from public.profiles p where p.id = uid), 30)
    into max_items;
  if (select count(distinct e->>'url') from jsonb_array_elements(items) e) > max_items then
    raise exception 'favorite_limit_reached'
      using errcode = 'P0001', detail = 'limit=' || max_items;
  end if;

  delete from public.favorites f where f.user_id = uid;
  insert into public.favorites (user_id, url, name, description, icon, sort_order)
  select uid, d.url, d.name, d.description, d.icon, d.sort_order
  from (
    select distinct on (e->>'url')
      e->>'url' as url,
      left(trim(e->>'name'), 100) as name,
      left(coalesce(trim(e->>'desc'), ''), 300) as description,
      nullif(e->>'icon', '') as icon,
      (ord - 1)::integer as sort_order
    from jsonb_array_elements(items) with ordinality as t(e, ord)
    order by e->>'url', ord
  ) d;

  return query
    select f.* from public.favorites f where f.user_id = uid order by f.sort_order, f.id;
end;
$$;
revoke execute on function public.set_favorites(jsonb) from public, anon;
grant execute on function public.set_favorites(jsonb) to authenticated;
