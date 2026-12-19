-- Stable group identifiers and optional group descriptions.
-- slug is the in-page anchor (/nav/<category>#<slug>), unique within a category,
-- so reordering groups no longer breaks links. nav_tree() returns both fields.

alter table public.site_groups
  add column slug text,
  add column description text;

-- Backfill existing groups. Known legacy groups get the slug of the group they
-- become in the new taxonomy (20261219090100_taxonomy_v2.sql reuses them);
-- anything else falls back to group-<id>.
-- Keep in sync with "legacySlugs" in scripts/taxonomy-v2.json.
with known (category_id, title, slug) as (
  values
    ('often', '综合', 'general'),
    ('study', '社区', 'community'),
    ('study', '前端', 'frontend'),
    ('study', '设计', 'design'),
    ('study', '系统', 'system'),
    ('study', '其他', 'other'),
    ('life', '新闻资讯', 'news'),
    ('life', '财经', 'finance'),
    ('life', '购物优惠', 'shopping'),
    ('life', '生活工具', 'services'),
    ('life', '有趣', 'fun'),
    ('life', '其他', 'other'),
    ('films', '综合', 'video'),
    ('films', '动漫', 'anime'),
    ('films', '国外', 'overseas'),
    ('films', '下载', 'download'),
    ('films', '其他', 'other'),
    ('tools', '软件/插件', 'software'),
    ('tools', '导航', 'directory'),
    ('tools', '在线工具', 'online'),
    ('tools', '网盘搜索', 'files'),
    ('tools', '打字练习', 'typing'),
    ('tools', '其他工具', 'other')
),
candidates as (
  select
    g.id,
    g.category_id,
    coalesce(k.slug, 'group-' || g.id) as slug
  from public.site_groups g
  left join known k on k.category_id = g.category_id and k.title = g.title
),
ranked as (
  select id, slug, row_number() over (partition by category_id, slug order by id) as n
  from candidates
)
update public.site_groups g
set slug = case when r.n = 1 then r.slug else r.slug || '-' || g.id end
from ranked r
where r.id = g.id;

alter table public.site_groups
  alter column slug set not null,
  add constraint site_groups_slug_check check (slug ~ '^[a-z][a-z0-9-]*$' and length(slug) <= 40),
  add constraint site_groups_description_check
    check (description is null or length(trim(description)) between 1 and 300),
  add constraint site_groups_category_id_slug_key unique (category_id, slug);

-- Same shape as before, plus slug and description on every group.
create or replace function public.nav_tree()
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
              'slug', g.slug,
              'description', g.description,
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
