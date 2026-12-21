# 2026-12 两级分类上线记录

> 这次上线已于 2026-12-20 在生产环境执行完毕。本文保留作为记录，也作为回滚时的参考；日常维护两级分类见「[两级分类](../catalog.md#两级分类)」。

本文记录两级分类和收藏分组的数据库迁移、上线顺序、回滚方法和本地验证命令。

## 两级分类的迁移

两个迁移：[20261219090000_site_group_slugs.sql](../../supabase/migrations/20261219090000_site_group_slugs.sql)（结构：分组 `slug`、`description`，`nav_tree()` 返回这两个字段）和 [20261219090100_taxonomy_v2.sql](../../supabase/migrations/20261219090100_taxonomy_v2.sql)（数据：新建分类与分组，按网址把网站移到新分组，删除迁空的旧分组）。数据迁移按网址匹配、不改网站 id、可重复执行；映射表里没有的网站（迁移文件生成之后在后台新增的）留在原分组，原分组排到新分组之后，上线后在后台手动归类。上线顺序和回滚见「[上线与回滚](#上线与回滚)」。

## 上线与回滚

两级分类、我的收藏、专题与文章、广告位一起上线时，数据库有三个迁移；专题、文章和广告位不需要改数据库。

| 迁移（按执行顺序） | 内容 |
| --- | --- |
| [20261219031000_favorite_categories.sql](../../supabase/migrations/20261219031000_favorite_categories.sql) | 收藏分组：`favorites.category_id`，`set_favorites` 接收可选的 `category` |
| [20261219090000_site_group_slugs.sql](../../supabase/migrations/20261219090000_site_group_slugs.sql) | 两级分类结构：分组 `slug`、`description`，`nav_tree()` 返回这两个字段 |
| [20261219090100_taxonomy_v2.sql](../../supabase/migrations/20261219090100_taxonomy_v2.sql) | 两级分类数据：新建分类与分组，按网址移动网站，删除迁空的旧分组 |

上线顺序：

1. 先发前端（合并到 main）。前端兼容迁移前的数据库：没有分组 `slug` 时锚点仍是 `#<分类>-<序号>`，有 `slug` 时用 `#<slug>`；`favorites.category_id` 不存在时收藏退回不带分组的查询并隐藏分组选项（登录后每次加载页面控制台会有一条 400，执行迁移后消失）。
2. 按文件名时间戳依次执行三个迁移，在第二个和第三个之间备份目录：
   1. 执行 `20261219031000_favorite_categories.sql` 和 `20261219090000_site_group_slugs.sql`。之后旧分组已有标识（例如 `/nav/films#video`），页面数据不变。
   2. 备份目录。备份放在不对外暴露的 schema 里，回滚时按这时的表结构恢复，所以要在结构迁移之后、数据迁移之前做：

      ~~~sql
      create schema if not exists backup;
      create table backup.categories as table public.categories;
      create table backup.site_groups as table public.site_groups;
      create table backup.sites as table public.sites;
      ~~~

   3. 执行 `20261219090100_taxonomy_v2.sql`。之后旧页面已经显示新分组，指向尚未生成页面的旧锚点停在当前页顶部。

   迁移命令见「[数据库变更](../backend.md#数据库变更)」。`db push` 会一次执行全部未执行的迁移，所以先把 `20261219090100_taxonomy_v2.sql` 暂时移出 `supabase/migrations` 再 push，备份后放回、再 push 一次；也可以在 SQL Editor 里按顺序分别执行三个文件的内容。
3. 同步快照并重新构建：手动运行 [catalog-sync.yml](../../.github/workflows/catalog-sync.yml)（或本地 `npm run catalog:pull` 后提交），main 重新发布后才会生成 `/nav/dev`、`/nav/design`、`/nav/news` 三个新页面、侧栏和站点地图。
4. 在 Search Console 重新提交站点地图。

执行数据迁移之后不要只回退前端：前端要按相反顺序回滚，先数据库后前端。旧版前端的指南查找只在「工具」分类里找 Carbon、Tool.lu、Supabase，遇到新分类的快照构建会失败。

回滚数据迁移（恢复第 2 步中的备份）：

~~~sql
begin;
-- 删除分类会把收藏的分组置空，先记下来，恢复后对仍存在的分类写回
create temporary table favorite_groups on commit drop as
  select user_id, url, category_id from public.favorites where category_id is not null;
delete from public.categories;  -- 级联删除分组和网站
insert into public.categories select * from backup.categories;
insert into public.site_groups overriding system value select * from backup.site_groups;
insert into public.sites overriding system value select * from backup.sites;
update public.favorites f set category_id = g.category_id
from favorite_groups g
where f.user_id = g.user_id and f.url = g.url
  and g.category_id in (select id from public.categories);
commit;
~~~

可选的进一步回滚（前端不依赖这些字段，可以保留）：

~~~sql
-- 撤销两级分类结构迁移：
-- 先把 20261218050308_init_navigation.sql 里的 nav_tree() 改成 create or replace 执行一遍，再执行
alter table public.site_groups drop column slug, drop column description;

-- 撤销收藏分组迁移：
-- 先把 20261218050310_user_favorites.sql 里的 set_favorites() 改成 create or replace 执行一遍，再执行
alter table public.favorites drop column category_id;
~~~

恢复备份会丢掉备份之后在后台做的改动和巡检记录；新分类（`ai`、`dev` 等）下的收藏分组会被置空。撤销后用 `npx supabase migration repair --status reverted <版本号>` 修正迁移记录，再同步快照、重新构建。

## 本地验证迁移

本地验证迁移（需 Docker）：

~~~sh
node scripts/taxonomy-sql.mjs legacy > /tmp/legacy.sql
npx supabase db reset --no-seed --version 20261218060000   # 旧结构
docker exec -i supabase_db_website-navigation psql -U postgres < /tmp/legacy.sql
npx supabase migration up                                 # 收藏分组、分组结构、分类数据三个迁移
docker exec -i supabase_db_website-navigation psql -U postgres -Atc "select nav_tree()" > /tmp/migrated.json
npx supabase db reset                                     # 全新库 + 新 seed
docker exec -i supabase_db_website-navigation psql -U postgres -Atc "select nav_tree()" > /tmp/seeded.json
cmp /tmp/migrated.json /tmp/seeded.json
~~~

迁移脚本的生成方法（`node scripts/taxonomy-sql.mjs` 的子命令）见「[两级分类](../catalog.md#两级分类)」。
