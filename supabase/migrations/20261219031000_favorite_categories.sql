-- Optional group for each private favorite: a top-level category id from the
-- public catalog. Whether an entry is "custom" is not stored; the frontend
-- derives it from the catalog by normalized URL.

alter table public.favorites
  add column category_id text
    references public.categories (id) on update cascade on delete set null;

-- Lets renaming or removing a category update its favorites without a full scan.
create index favorites_category_id_idx on public.favorites (category_id)
  where category_id is not null;

-- Same contract as before, plus an optional "category" per item. Unknown ids
-- (or non-string values) are stored as null. Older clients that omit the field
-- keep working, and the RLS policies, quota trigger and grants are unchanged.
create or replace function public.set_favorites(items jsonb)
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
  insert into public.favorites (user_id, url, name, description, icon, category_id, sort_order)
  select uid, d.url, d.name, d.description, d.icon, c.id, d.sort_order
  from (
    select distinct on (e->>'url')
      e->>'url' as url,
      left(trim(e->>'name'), 100) as name,
      left(coalesce(trim(e->>'desc'), ''), 300) as description,
      nullif(e->>'icon', '') as icon,
      case when jsonb_typeof(e->'category') = 'string' then e->>'category' end as category,
      (ord - 1)::integer as sort_order
    from jsonb_array_elements(items) with ordinality as t(e, ord)
    order by e->>'url', ord
  ) d
  left join public.categories c on c.id = d.category;

  return query
    select f.* from public.favorites f where f.user_id = uid order by f.sort_order, f.id;
end;
$$;
revoke execute on function public.set_favorites(jsonb) from public, anon;
grant execute on function public.set_favorites(jsonb) to authenticated;
