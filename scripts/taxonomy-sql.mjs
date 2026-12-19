// Generates SQL for the two-level taxonomy described in scripts/taxonomy-v2.json.
//
//   node scripts/taxonomy-sql.mjs seed      > supabase/seed.sql
//   node scripts/taxonomy-sql.mjs migration > supabase/migrations/20261219090100_taxonomy_v2.sql
//   node scripts/taxonomy-sql.mjs legacy    > legacy.sql  (catalog as-is in the old schema, for testing)
//   node scripts/taxonomy-sql.mjs tree      > tree.json   (nav_tree() shape after the migration)
//   node scripts/taxonomy-sql.mjs report    > report.md   (old -> new location of every site)
//
// The input catalog is data/catalog.json (nav_tree() shape), or --catalog <file>.
// "seed" and "tree" apply migrate() below, which mirrors the SQL of the data
// migration step by step, so "legacy data + migration" and "fresh database +
// seed" end up with the same nav_tree().
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const mode = args[0];
const catalogFlag = args.indexOf("--catalog");
const catalogPath =
  catalogFlag >= 0
    ? args[catalogFlag + 1]
    : new URL("../data/catalog.json", import.meta.url);
const taxonomy = JSON.parse(
  readFileSync(new URL("./taxonomy-v2.json", import.meta.url), "utf8"),
);
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
const keep = new Set(taxonomy.keep);

const vocabulary = taxonomy.categories.flatMap((category, c) =>
  category.groups.map((group, sort) => ({
    category: category.id,
    categorySort: c + 1,
    ...group,
    sort,
  })),
);
const targets = new Map();
for (const group of vocabulary) {
  group.sites.forEach((url, sort) => {
    if (targets.has(url)) throw new Error("URL listed twice: " + url);
    targets.set(url, { category: group.category, slug: group.slug, sort });
  });
}
const inVocabulary = (category, slug) =>
  vocabulary.some((v) => v.category === category && v.slug === slug);

const sql = (value) =>
  value === null || value === undefined
    ? "null"
    : typeof value === "boolean" || typeof value === "number"
      ? String(value)
      : "'" + String(value).replace(/'/g, "''") + "'";

// Rows as a database seeded from the catalog would hold them: ids follow
// insertion order, sort is the position in the list.
function load(tree) {
  let groupId = 0;
  let siteId = 0;
  return tree.map((category, c) => ({
    id: category.id,
    title: category.title,
    icon: category.icon ?? null,
    description: category.description ?? null,
    listed: category.listed ?? true,
    sort: c,
    groups: category.sub.map((group, g) => {
      const id = ++groupId;
      return {
        id,
        slug:
          group.slug ??
          taxonomy.legacySlugs[category.id + "/" + group.title] ??
          "group-" + id,
        title: group.title,
        icon: group.icon ?? null,
        description: group.description ?? null,
        sort: g,
        sites: group.item.map((site, s) => ({
          id: ++siteId,
          name: site.name,
          url: site.url,
          description: site.desc,
          icon: site.icon ?? null,
          tag: site.tag || null,
          disabled: !!site.disabled,
          sort: s,
          from: category.title + " / " + group.title,
        })),
      };
    }),
  }));
}

// Mirrors the data migration (see migrationSql) on in-memory rows.
function migrate(db, log = () => {}) {
  if (!db.some((c) => c.groups.some((g) => g.sites.length))) return db;
  const category = (id) => db.find((c) => c.id === id);
  // 1. Categories.
  taxonomy.categories.forEach((t, i) => {
    const fields = {
      title: t.title,
      description: t.description,
      listed: true,
      sort: i + 1,
    };
    const existing = category(t.id);
    if (existing) Object.assign(existing, fields);
    else db.push({ id: t.id, icon: null, groups: [], ...fields });
  });
  // 2. Groups: reuse by slug, then by title; create only groups with sites.
  let nextGroupId =
    Math.max(0, ...db.flatMap((c) => c.groups.map((g) => g.id))) + 1;
  for (const v of vocabulary) {
    const groups = category(v.category).groups;
    if (!v.sites.length || groups.some((g) => g.slug === v.slug)) continue;
    const byTitle = groups.find((g) => g.title === v.title);
    if (byTitle) byTitle.slug = v.slug;
  }
  for (const v of vocabulary) {
    const groups = category(v.category).groups;
    const fields = {
      title: v.title,
      description: v.description,
      icon: null,
      sort: v.sort,
    };
    const existing = groups.find((g) => g.slug === v.slug);
    if (existing) Object.assign(existing, fields);
    else if (v.sites.length)
      groups.push({ id: nextGroupId++, slug: v.slug, sites: [], ...fields });
  }
  // 3. Sites: move listed URLs; the oldest row wins when a URL repeats.
  const rows = db
    .filter((c) => !keep.has(c.id))
    .flatMap((c) =>
      c.groups.flatMap((group) =>
        group.sites
          .filter((site) => targets.has(site.url))
          .map((site) => ({ site, group })),
      ),
    )
    .sort((a, b) => a.site.id - b.site.id);
  const seen = new Set();
  const sources = new Set();
  for (const { site, group } of rows) {
    sources.add(group);
    group.sites.splice(group.sites.indexOf(site), 1);
    const target = targets.get(site.url);
    if (seen.has(site.url)) {
      log({ site, to: null });
      continue;
    }
    seen.add(site.url);
    const to = category(target.category).groups.find(
      (g) => g.slug === target.slug,
    );
    site.sort = target.sort;
    to.sites.push(site);
    log({ site, to: { category: category(target.category), group: to } });
  }
  // 4. Drop groups this migration emptied.
  for (const c of db) {
    c.groups = c.groups.filter(
      (g) =>
        !sources.has(g) || g.sites.length || inVocabulary(c.id, g.slug),
    );
  }
  // 5. Groups outside the vocabulary go after the new groups.
  for (const t of taxonomy.categories) {
    for (const g of category(t.id).groups) {
      if (!inVocabulary(t.id, g.slug) && g.sort < 1000) g.sort += 1000;
    }
  }
  return db;
}

const bySortThenId = (a, b) =>
  a.sort - b.sort || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
function ordered(db) {
  return [...db].sort(bySortThenId).map((c) => ({
    ...c,
    groups: [...c.groups].sort(bySortThenId).map((g) => ({
      ...g,
      sites: [...g.sites].sort(bySortThenId),
    })),
  }));
}

function strip(object) {
  return Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== null),
  );
}

function tree(db) {
  return ordered(db).map((c) =>
    strip({
      id: c.id,
      title: c.title,
      icon: c.icon,
      description: c.description,
      listed: c.listed,
      sub: c.groups.map((g) =>
        strip({
          title: g.title,
          slug: g.slug,
          description: g.description,
          icon: g.icon,
          item: g.sites.map((s) =>
            strip({
              name: s.name,
              url: s.url,
              desc: s.description,
              icon: s.icon,
              tag: s.tag,
              disabled: s.disabled || null,
            }),
          ),
        }),
      ),
    }),
  );
}

function seedSql(db, { legacy = false } = {}) {
  const lines = [
    legacy
      ? "-- Catalog in the pre-taxonomy schema (no group slug/description), generated by `node scripts/taxonomy-sql.mjs legacy`. For testing the data migration only."
      : "-- Generated by `node scripts/taxonomy-sql.mjs seed` from data/catalog.json and scripts/taxonomy-v2.json. Do not edit by hand.",
    "-- Loaded by `supabase db reset` and `db push --include-seed`.",
  ];
  for (const c of ordered(db)) {
    lines.push(
      "",
      "-- " + c.title,
      "insert into public.categories (id, title, icon, description, listed, sort) values (" +
        [c.id, c.title, c.icon, c.description, c.listed, c.sort]
          .map(sql)
          .join(", ") +
        ");",
    );
    for (const g of c.groups) {
      lines.push(
        legacy
          ? "insert into public.site_groups (category_id, title, icon, sort) values (" +
              [c.id, g.title, g.icon, g.sort].map(sql).join(", ") +
              ");"
          : "insert into public.site_groups (category_id, slug, title, icon, description, sort) values (" +
              [c.id, g.slug, g.title, g.icon, g.description, g.sort]
                .map(sql)
                .join(", ") +
              ");",
      );
      if (!g.sites.length) continue;
      lines.push(
        "insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)",
        "select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values",
        g.sites
          .map(
            (s) =>
              "  (" +
              [s.name, s.url, s.description, s.icon, s.tag, s.disabled, s.sort]
                .map(sql)
                .join(", ") +
              ")",
          )
          .join(",\n"),
        ") as v(name, url, description, icon, tag, disabled, sort)",
        "cross join (select id from public.site_groups where category_id = " +
          sql(c.id) +
          (legacy
            ? " and title = " + sql(g.title)
            : " and slug = " + sql(g.slug)) +
          ") g;",
      );
    }
  }
  return lines.join("\n") + "\n";
}

// Where each catalog site comes from, for comments in the migration.
function origins() {
  const result = new Map();
  for (const category of catalog) {
    if (keep.has(category.id)) continue;
    for (const group of category.sub) {
      for (const site of group.item) {
        const list = result.get(site.url) ?? [];
        list.push(category.title + "/" + group.title + " · " + site.name);
        result.set(site.url, list);
      }
    }
  }
  return result;
}

function migrationSql() {
  const from = origins();
  const comment = (text) => text.replace(/\s+/g, " ").replace(/\*\//g, "* /");
  const categoryRows = taxonomy.categories.map(
    (c, i) =>
      "    (" + [c.id, c.title, c.description, i + 1].map(sql).join(", ") + ")",
  );
  const groupRows = vocabulary.map(
    (g) =>
      "    (" +
      [g.category, g.slug, g.title, g.description, g.sort, g.sites.length > 0]
        .map(sql)
        .join(", ") +
      ")",
  );
  const siteRows = [];
  for (const g of vocabulary) {
    if (!g.sites.length) continue;
    siteRows.push("    -- " + g.category + "/" + g.slug + " " + g.title);
    g.sites.forEach((url, sort) => {
      siteRows.push(
        "    (" +
          [url, g.category, g.slug, sort].map(sql).join(", ") +
          "), -- " +
          comment((from.get(url) ?? ["(not in snapshot)"]).join(" | ")),
      );
    });
  }
  // The last row closes the statement (before its trailing comment).
  const last = siteRows.findLastIndex((row) => row.startsWith("    ("));
  siteRows[last] = siteRows[last].replace(/\), -- /, "); -- ");
  const keepList = [...keep].map(sql).join(", ");
  return `-- Two-level taxonomy, data step (structure: 20261219090000_site_group_slugs.sql).
-- Generated by \`node scripts/taxonomy-sql.mjs migration\` from scripts/taxonomy-v2.json;
-- scripts/taxonomy-sql.mjs mirrors these steps to build supabase/seed.sql.
--
-- * Idempotent: running it again changes nothing.
-- * Sites are matched by URL and keep their id. Sites in ${[...keep].join(", ")} are never touched.
-- * Sites whose URL is not listed stay where they are; their groups are kept and
--   sorted after the new groups.
-- * When several sites share a listed URL, the oldest (lowest id) is kept and the
--   others are deleted, since one group cannot hold the same URL twice.
-- * Groups are matched by (category, slug), then by title, and updated in place.
--   Vocabulary groups without listed sites are not created, only updated if present.
-- * Groups emptied by the migration are deleted.
-- * An empty catalog (fresh database) is skipped: supabase/seed.sql has the new structure.

do $migration$
begin
  if not exists (select 1 from public.sites) then
    raise notice 'taxonomy v2: catalog is empty, nothing to migrate';
    return;
  end if;

  create temporary table taxonomy_categories (
    id text primary key,
    title text not null,
    description text not null,
    sort integer not null
  ) on commit drop;
  insert into taxonomy_categories (id, title, description, sort) values
${categoryRows.join(",\n")};

  create temporary table taxonomy_groups (
    category_id text not null,
    slug text not null,
    title text not null,
    description text not null,
    sort integer not null,
    has_sites boolean not null,
    primary key (category_id, slug)
  ) on commit drop;
  insert into taxonomy_groups (category_id, slug, title, description, sort, has_sites) values
${groupRows.join(",\n")};

  create temporary table taxonomy_sites (
    url text primary key,
    category_id text not null,
    slug text not null,
    sort integer not null
  ) on commit drop;
  insert into taxonomy_sites (url, category_id, slug, sort) values
${siteRows.join("\n")}

  -- 1. Top-level categories. Existing ids are kept so /nav/<id> stays valid.
  insert into public.categories (id, title, description, listed, sort)
  select id, title, description, true, sort from taxonomy_categories
  on conflict (id) do update
    set title = excluded.title,
        description = excluded.description,
        listed = true,
        sort = excluded.sort;

  -- 2. Groups: adopt a same-titled group before creating one, then update all
  --    vocabulary groups that exist and create the missing ones that get sites.
  update public.site_groups g
  set slug = t.slug
  from taxonomy_groups t
  where t.has_sites
    and g.category_id = t.category_id
    and g.title = t.title
    and g.slug <> t.slug
    and not exists (
      select 1 from public.site_groups x
      where x.category_id = t.category_id and x.slug = t.slug
    );

  update public.site_groups g
  set title = t.title, description = t.description, icon = null, sort = t.sort
  from taxonomy_groups t
  where g.category_id = t.category_id and g.slug = t.slug;

  insert into public.site_groups (category_id, slug, title, description, sort)
  select t.category_id, t.slug, t.title, t.description, t.sort
  from taxonomy_groups t
  join taxonomy_categories c on c.id = t.category_id
  where t.has_sites
    and not exists (
      select 1 from public.site_groups g
      where g.category_id = t.category_id and g.slug = t.slug
    )
  order by c.sort, t.sort;

  -- 3. Sites.
  create temporary table taxonomy_moves on commit drop as
  select
    s.id,
    s.group_id as from_group,
    g.id as to_group,
    t.sort,
    row_number() over (partition by s.url order by s.id) as n
  from public.sites s
  join public.site_groups src on src.id = s.group_id
  join taxonomy_sites t on t.url = s.url
  join public.site_groups g on g.category_id = t.category_id and g.slug = t.slug
  where src.category_id not in (${keepList});

  delete from public.sites s
  using taxonomy_moves m
  where s.id = m.id and m.n > 1;

  update public.sites s
  set group_id = m.to_group, sort = m.sort
  from taxonomy_moves m
  where s.id = m.id
    and m.n = 1
    and (s.group_id, s.sort) is distinct from (m.to_group, m.sort);

  -- 4. Groups emptied by this migration.
  delete from public.site_groups g
  where g.id in (select from_group from taxonomy_moves)
    and not exists (
      select 1 from taxonomy_groups t
      where t.category_id = g.category_id and t.slug = g.slug
    )
    and not exists (select 1 from public.sites s where s.group_id = g.id);

  -- 5. Groups outside the vocabulary that remain go after the new groups.
  update public.site_groups g
  set sort = g.sort + 1000
  where g.sort < 1000
    and g.category_id in (select id from taxonomy_categories)
    and not exists (
      select 1 from taxonomy_groups t
      where t.category_id = g.category_id and t.slug = g.slug
    );
end;
$migration$;
`;
}

function report() {
  const moves = [];
  migrate(load(catalog), (move) => moves.push(move));
  const lines = [
    "# 归类清单：旧位置 → 新位置",
    "",
    "由 `node scripts/taxonomy-sql.mjs report` 生成。",
    "",
    "| 旧位置 | 网站 | 新位置 |",
    "| --- | --- | --- |",
  ];
  for (const { site, to } of moves) {
    lines.push(
      "| " +
        [
          site.from,
          site.name.replace(/\|/g, "\\|"),
          to ? to.category.title + " / " + to.group.title : "重复网址，删除",
        ].join(" | ") +
        " |",
    );
  }
  for (const category of catalog.filter((c) => keep.has(c.id))) {
    for (const group of category.sub) {
      for (const site of group.item) {
        lines.push(
          "| " +
            [category.title + " / " + group.title, site.name, "不变"].join(
              " | ",
            ) +
            " |",
        );
      }
    }
  }
  return lines.join("\n") + "\n";
}

function check() {
  const listed = new Set(
    catalog
      .filter((c) => !keep.has(c.id))
      .flatMap((c) => c.sub.flatMap((g) => g.item.map((s) => s.url))),
  );
  const unmapped = [...listed].filter((url) => !targets.has(url));
  const unknown = [...targets.keys()].filter((url) => !listed.has(url));
  if (unknown.length)
    console.warn("-- Listed URLs missing from the catalog:\n" + unknown.join("\n"));
  return unmapped;
}

const output = {
  seed() {
    const unmapped = check();
    if (unmapped.length)
      throw new Error("Sites without a target group:\n" + unmapped.join("\n"));
    return seedSql(migrate(load(catalog)));
  },
  migration: migrationSql,
  legacy: () => seedSql(load(catalog), { legacy: true }),
  tree: () => JSON.stringify(tree(migrate(load(catalog))), null, 2) + "\n",
  report,
}[mode];
if (!output) {
  console.error(
    "Usage: node scripts/taxonomy-sql.mjs <seed|migration|legacy|tree|report> [--catalog file]",
  );
  process.exit(1);
}
process.stdout.write(output());
