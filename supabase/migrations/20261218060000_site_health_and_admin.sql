-- Link health tracking for sites, an admin role, and admin-only management RPCs.

------------------------------------------------------------------------------
-- Admins
------------------------------------------------------------------------------
alter table public.profiles add column is_admin boolean not null default false;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- One permissive policy: yourself, or everyone when you are an admin.
drop policy "Users read their own profile" on public.profiles;
create policy "Users read their own profile; admins read all" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()));

------------------------------------------------------------------------------
-- Catalog writes for admins (reads stay public)
------------------------------------------------------------------------------
create policy "Admins add categories" on public.categories
  for insert to authenticated with check ((select public.is_admin()));
create policy "Admins edit categories" on public.categories
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins remove categories" on public.categories
  for delete to authenticated using ((select public.is_admin()));

create policy "Admins add groups" on public.site_groups
  for insert to authenticated with check ((select public.is_admin()));
create policy "Admins edit groups" on public.site_groups
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins remove groups" on public.site_groups
  for delete to authenticated using ((select public.is_admin()));

create policy "Admins add sites" on public.sites
  for insert to authenticated with check ((select public.is_admin()));
create policy "Admins edit sites" on public.sites
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins remove sites" on public.sites
  for delete to authenticated using ((select public.is_admin()));

grant insert, update, delete on public.categories, public.site_groups, public.sites to authenticated;

------------------------------------------------------------------------------
-- Link health
------------------------------------------------------------------------------
alter table public.sites
  add column disabled_reason text check (disabled_reason in ('manual', 'auto')),
  add column check_status text check (check_status in ('ok', 'warn', 'down')),
  add column check_detail text check (length(check_detail) <= 200),
  add column checked_at timestamptz,
  add column fail_count integer not null default 0 check (fail_count >= 0);

update public.sites set disabled_reason = 'manual' where disabled;
alter table public.sites
  add constraint sites_disabled_reason_matches
  check (disabled = (disabled_reason is not null));
create index sites_url_idx on public.sites (url);

-- Keeps disabled/disabled_reason consistent and only bumps updated_at for
-- content edits, not for health-check bookkeeping.
create function public.sites_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.disabled and new.disabled_reason is null then
    new.disabled_reason := 'manual';
  elsif not new.disabled then
    new.disabled_reason := null;
  end if;
  if tg_op = 'UPDATE' then
    -- An admin re-enabling a site restarts the failure count.
    if old.disabled and not new.disabled and new.fail_count = old.fail_count then
      new.fail_count := 0;
    end if;
    if (new.group_id, new.name, new.url, new.description, new.icon, new.tag, new.disabled, new.sort)
       is distinct from
       (old.group_id, old.name, old.url, old.description, old.icon, old.tag, old.disabled, old.sort) then
      new.updated_at := now();
    end if;
  end if;
  return new;
end;
$$;

drop trigger sites_touch_updated_at on public.sites;
drop function public.touch_updated_at();
create trigger sites_before_write
before insert or update on public.sites
for each row execute function public.sites_before_write();

-- Called by the scheduled link check (service role only).
-- results: [{ "url": "...", "status": "ok" | "warn" | "down", "detail": "..." }]
-- "down" this many runs in a row marks a site disabled (reason 'auto');
-- the next "ok" restores sites that were disabled automatically.
create function public.record_site_checks(results jsonb, down_after integer default 3)
returns table (site_id bigint, name text, url text, status text, action text, fail_count integer)
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  if results is null or jsonb_typeof(results) <> 'array' then
    raise exception 'invalid_results' using errcode = '22023';
  end if;
  return query
  with input as (
    select distinct on (r->>'url')
      r->>'url' as url,
      r->>'status' as status,
      left(r->>'detail', 200) as detail
    from jsonb_array_elements(results) r
    where r->>'status' in ('ok', 'warn', 'down')
  ),
  planned as (
    select
      s.id,
      s.name,
      s.url,
      i.status,
      i.detail,
      case i.status
        when 'ok' then 0
        when 'down' then s.fail_count + 1
        else s.fail_count
      end as next_fails,
      case
        when i.status = 'ok' and s.disabled_reason = 'auto' then 'restored'
        when i.status = 'down' and s.fail_count + 1 >= down_after and not s.disabled then 'disabled'
      end as action
    from public.sites s
    join input i on i.url = s.url
  ),
  applied as (
    update public.sites s set
      check_status = p.status,
      check_detail = p.detail,
      checked_at = now(),
      fail_count = p.next_fails,
      disabled = case p.action when 'restored' then false when 'disabled' then true else s.disabled end,
      disabled_reason = case p.action when 'restored' then null when 'disabled' then 'auto' else s.disabled_reason end
    from planned p
    where s.id = p.id
    returning s.id
  )
  select p.id, p.name, p.url, p.status, p.action, p.next_fails
  from planned p
  where p.id in (select a.id from applied a)
    and (p.action is not null or p.status <> 'ok')
  order by p.action nulls last, p.next_fails desc, p.id;
end;
$$;
revoke execute on function public.record_site_checks(jsonb, integer) from public, anon, authenticated;
grant execute on function public.record_site_checks(jsonb, integer) to service_role;

------------------------------------------------------------------------------
-- User management (admins only)
------------------------------------------------------------------------------
create function public.admin_list_users()
returns table (
  id uuid,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  banned boolean,
  plan text,
  favorite_limit integer,
  is_admin boolean,
  favorites bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select
      u.id,
      u.email::text,
      u.created_at,
      u.last_sign_in_at,
      coalesce(u.banned_until > now(), false),
      coalesce(p.plan, 'free'),
      coalesce(p.favorite_limit, 30),
      coalesce(p.is_admin, false),
      (select count(*) from public.favorites f where f.user_id = u.id)
    from auth.users u
    left join public.profiles p on p.id = u.id
    order by u.created_at desc;
end;
$$;

create function public.admin_update_users(
  ids uuid[],
  new_plan text default null,
  new_limit integer default null,
  ban boolean default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed integer := 0;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if ban is not null and exists (
    select 1 from public.profiles p
    where p.id = any(ids) and (p.is_admin or p.id = (select auth.uid()))
  ) then
    raise exception 'cannot_ban_admin' using errcode = '42501';
  end if;
  if new_plan is not null or new_limit is not null then
    insert into public.profiles (id)
    select u.id from auth.users u where u.id = any(ids)
    on conflict (id) do nothing;
    update public.profiles p set
      plan = coalesce(new_plan, p.plan),
      favorite_limit = coalesce(new_limit, p.favorite_limit)
    where p.id = any(ids);
    get diagnostics changed = row_count;
  end if;
  if ban is not null then
    update auth.users u
    -- GoTrue cannot parse 'infinity', so a ban lasts 100 years.
    set banned_until = case when ban then now() + interval '100 years' end
    where u.id = any(ids);
    get diagnostics changed = row_count;
    if ban then
      -- End existing sessions so refresh tokens stop working.
      delete from auth.sessions s where s.user_id = any(ids);
    end if;
  end if;
  return changed;
end;
$$;

create function public.admin_delete_users(ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.profiles p
    where p.id = any(ids) and (p.is_admin or p.id = (select auth.uid()))
  ) then
    raise exception 'cannot_delete_admin' using errcode = '42501';
  end if;
  delete from auth.users u where u.id = any(ids);
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke execute on function public.admin_list_users() from public, anon;
revoke execute on function public.admin_update_users(uuid[], text, integer, boolean) from public, anon;
revoke execute on function public.admin_delete_users(uuid[]) from public, anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_update_users(uuid[], text, integer, boolean) to authenticated;
grant execute on function public.admin_delete_users(uuid[]) to authenticated;
