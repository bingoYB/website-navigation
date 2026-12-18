-- Navigation catalog: categories (top-level tabs) -> groups -> sites.
-- Public read-only through the Data API; edits go through the dashboard or service role.

create table public.categories (
  id text primary key check (id ~ '^[a-z][a-z0-9-]*$'),
  title text not null check (length(trim(title)) > 0),
  icon text,
  description text,
  -- Hidden categories (for example the default "often" list) are not shown in the menu.
  listed boolean not null default true,
  sort integer not null default 0
);

create table public.site_groups (
  id bigint generated always as identity primary key,
  category_id text not null references public.categories (id) on update cascade on delete cascade,
  title text not null check (length(trim(title)) > 0),
  icon text,
  sort integer not null default 0,
  unique (category_id, title)
);
create index site_groups_category_sort_idx on public.site_groups (category_id, sort);

create table public.sites (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.site_groups (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  url text not null check (url ~ '^https?://' and length(url) <= 2048),
  description text not null check (length(trim(description)) > 0),
  icon text,
  tag text,
  disabled boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_id, url)
);
create index sites_group_sort_idx on public.sites (group_id, sort);

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger sites_touch_updated_at
before update on public.sites
for each row execute function public.touch_updated_at();

alter table public.categories enable row level security;
alter table public.site_groups enable row level security;
alter table public.sites enable row level security;

create policy "Catalog is public" on public.categories
  for select to anon, authenticated using (true);
create policy "Catalog is public" on public.site_groups
  for select to anon, authenticated using (true);
create policy "Catalog is public" on public.sites
  for select to anon, authenticated using (true);

revoke all on public.categories, public.site_groups, public.sites from anon, authenticated;
grant select on public.categories, public.site_groups, public.sites to anon, authenticated;

-- Whole catalog in the shape the frontend uses (data/schema.ts), in one request.
create function public.nav_tree()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_agg(category order by sort, id), '[]'::jsonb)
  from (
    select
      c.sort,
      c.id,
      jsonb_strip_nulls(jsonb_build_object(
        'id', c.id,
        'title', c.title,
        'icon', c.icon,
        'description', c.description,
        'listed', c.listed,
        'sub', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'title', g.title,
              'icon', g.icon,
              'item', coalesce((
                select jsonb_agg(
                  jsonb_build_object(
                    'name', s.name,
                    'url', s.url,
                    'desc', s.description,
                    'icon', s.icon,
                    'tag', nullif(s.tag, ''),
                    'disabled', case when s.disabled then true end
                  )
                  order by s.sort, s.id
                )
                from public.sites s
                where s.group_id = g.id
              ), '[]'::jsonb)
            )
            order by g.sort, g.id
          )
          from public.site_groups g
          where g.category_id = c.id
        ), '[]'::jsonb)
      )) as category
    from public.categories c
  ) as categories;
$$;

revoke execute on function public.nav_tree() from public;
grant execute on function public.nav_tree() to anon, authenticated;
