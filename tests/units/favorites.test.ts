import type { Category } from "../../data/schema";
import {
  catalogIndex,
  categoryOf,
  countFavorites,
  deriveCategories,
  dropRetired,
  groupFavorites,
  isCustom,
  isDefaultList,
  matchesFilter,
  normalizeUrl,
  parseFavoriteInput,
  parseFavorites,
  swapFavorites,
  topCategories,
  upsertFavorite,
  withSummary,
  type Favorite,
} from "../../utils/favorites";

const tree: Category[] = [
  {
    id: "often",
    title: "常用推荐",
    listed: false,
    sub: [
      {
        title: "常用",
        item: [{ name: "热榜", url: "https://tophub.today/", desc: "热点" }],
      },
    ],
  },
  {
    id: "tools",
    title: "工具",
    sub: [
      {
        title: "图片",
        item: [
          {
            name: "Photopea",
            url: "https://www.photopea.com/",
            desc: "在线图像编辑",
            icon: "https://www.photopea.com/favicon.ico",
            tag: "图片",
          },
          { name: "热榜", url: "https://tophub.today", desc: "热点" },
        ],
      },
    ],
  },
  {
    id: "study",
    title: "知识",
    sub: [
      {
        title: "文档",
        item: [{ name: "MDN", url: "https://developer.mozilla.org/", desc: "Web 文档" }],
      },
    ],
  },
];
const sites = tree.flatMap((c) => c.sub.flatMap((g) => g.item));
const index = catalogIndex(sites);
const custom: Favorite = {
  url: "https://example.com/notes",
  name: "我的笔记",
  desc: "",
  category: null,
};

test("custom entries are those whose normalized URL is not in the catalog", () => {
  expect(isCustom({ url: "https://photopea.com" }, index)).toBe(false);
  expect(isCustom({ url: "http://WWW.PHOTOPEA.COM/#top" }, index)).toBe(false);
  // Hidden categories such as "often" still count as the public catalog.
  expect(isCustom({ url: "https://tophub.today/" }, index)).toBe(false);
  expect(isCustom(custom, index)).toBe(true);
  expect(countFavorites([custom, sites[0]], index)).toEqual({
    all: 2,
    catalog: 1,
    custom: 1,
  });
  expect(matchesFilter(custom, "custom", index)).toBe(true);
  expect(matchesFilter(custom, "catalog", index)).toBe(false);
  expect(matchesFilter(custom, "all", index)).toBe(true);
});

test("stored lists keep loading: old entries, extra fields and bad items", () => {
  const old = [{ name: "MDN", url: "https://developer.mozilla.org/", desc: "Web 文档" }];
  expect(parseFavorites(old)).toEqual(old);
  expect(
    parseFavorites([
      { ...custom, category: "tools" },
      { name: "dup", url: "https://EXAMPLE.com/notes/", desc: "x" },
      { name: "", url: "https://a.example.com/", desc: "x" },
      { name: "bad", url: "javascript:alert(1)", desc: "x" },
      { name: "unparsable", url: "https://javascript:alert(1)", desc: "x" },
      { name: "creds", url: "https://u:p@example.org/", desc: "x" },
      { name: "no desc", url: "https://b.example.com/" },
      "nonsense",
    ]),
  ).toEqual([
    { ...custom, category: "tools" },
    { name: "no desc", url: "https://b.example.com/", desc: "" },
  ]);
  expect(() => parseFavorites({})).toThrow();
});

test("form input is normalized and validated like catalog URLs", () => {
  expect(normalizeUrl(" example.com/path ")).toBe("https://example.com/path");
  expect(normalizeUrl("http://example.com")).toBe("http://example.com/");
  for (const bad of ["", "javascript:alert(1)", "ftp://example.com/", "localhost"])
    expect(normalizeUrl(bad)).toBeNull();

  const ok = parseFavoriteInput({
    url: "https://www.example.com/a",
    name: "  ",
    desc: " 简介 ",
    category: "",
  });
  expect(ok).toEqual({
    ok: true,
    value: {
      url: "https://www.example.com/a",
      name: "example.com",
      desc: "简介",
      category: null,
    },
  });
  const base = { url: "https://example.com/", name: "名", desc: "", category: "tools" };
  expect(parseFavoriteInput(base)).toMatchObject({ ok: true, value: { category: "tools" } });
  expect(parseFavoriteInput({ ...base, url: "" })).toEqual({ ok: false, error: "请填写网址" });
  expect(parseFavoriteInput({ ...base, url: "https://u:p@example.com/" })).toEqual({
    ok: false,
    error: "网址不能包含账号密码",
  });
  expect(parseFavoriteInput({ ...base, url: "mailto:me@example.com" }).ok).toBe(false);
  expect(parseFavoriteInput({ ...base, name: "名".repeat(101) }).ok).toBe(false);
  expect(parseFavoriteInput({ ...base, name: "名".repeat(100) }).ok).toBe(true);
  expect(parseFavoriteInput({ ...base, desc: "长".repeat(301) }).ok).toBe(false);
});

test("adding dedupes by normalized URL and adopts catalog data", () => {
  const added = upsertFavorite([], custom, index);
  expect(added).toEqual({ ok: true, list: [custom], item: custom });

  const again = upsertFavorite([custom], { ...custom, url: "http://www.example.com/notes/" }, index);
  expect(again).toEqual({ ok: false, error: "「我的笔记」已在收藏中" });

  const listed = upsertFavorite(
    [custom],
    { url: "http://photopea.com", name: "我起的名字", desc: "", category: "study" },
    index,
  );
  expect(listed.ok && listed.item).toEqual({
    url: "https://www.photopea.com/",
    name: "Photopea",
    desc: "在线图像编辑",
    icon: "https://www.photopea.com/favicon.ico",
    tag: "图片",
    category: "study",
  });
  expect(listed.ok && isCustom(listed.item, index)).toBe(false);
  expect(listed.ok && listed.list.length).toBe(2);
});

test("editing replaces in place and may keep its own URL", () => {
  const other: Favorite = { url: "https://other.example/", name: "其他", desc: "" };
  const list = [custom, other];
  const renamed = upsertFavorite(list, { ...custom, name: "新名字" }, index, custom.url);
  expect(renamed.ok && renamed.list.map((f) => f.name)).toEqual(["新名字", "其他"]);

  const clash = upsertFavorite(list, { ...custom, url: "https://other.example" }, index, custom.url);
  expect(clash.ok).toBe(false);

  const gone = upsertFavorite(list, custom, index, "https://missing.example/");
  expect(gone.ok).toBe(false);
});

test("new entries get the catalog category unless one was chosen", () => {
  const derive = (url: string) => categoryOf(url, tree);
  expect(derive("https://photopea.com")).toBe("tools");
  // A site in both "often" (hidden) and "tools" belongs to the listed one.
  expect(derive("https://tophub.today/")).toBe("tools");
  expect(derive("https://example.com/")).toBeUndefined();
  expect(topCategories(tree).map((c) => c.id)).toEqual(["tools", "study"]);

  const existing: Favorite = { url: "https://developer.mozilla.org/", name: "MDN", desc: "x" };
  const next = deriveCategories(
    [
      existing,
      { url: "https://www.photopea.com/", name: "Photopea", desc: "x" },
      { url: "https://tophub.today/", name: "热榜", desc: "x", category: null },
      custom,
    ],
    [existing],
    derive,
  );
  expect(next.map((f) => f.category)).toEqual([undefined, "tools", null, null]);
  expect(next[0]).toBe(existing);
});

test("groups follow category order with 未分类 last", () => {
  const list: Favorite[] = [
    { url: "https://a.example/", name: "A", desc: "", category: "study" },
    { url: "https://b.example/", name: "B", desc: "" },
    { url: "https://c.example/", name: "C", desc: "", category: "tools" },
    { url: "https://d.example/", name: "D", desc: "", category: "gone" },
    { url: "https://e.example/", name: "E", desc: "", category: "study" },
  ];
  const groups = groupFavorites(list, [
    { id: "tools", title: "工具" },
    { id: "life", title: "生活" },
    { id: "study", title: "知识" },
  ]);
  expect(groups.map((g) => [g.id, g.title, g.items.map((f) => f.name).join("")])).toEqual([
    ["tools", "工具", "C"],
    ["study", "知识", "AE"],
    [null, "未分类", "BD"],
  ]);
  expect(groupFavorites([], [{ id: "tools", title: "工具" }])).toEqual([]);
});

test("moving swaps two entries and leaves the rest in place", () => {
  const list: Favorite[] = ["a", "b", "c", "d"].map((x) => ({
    url: `https://${x}.example/`,
    name: x,
    desc: "",
  }));
  const names = (l: Favorite[]) => l.map((f) => f.name).join("");
  expect(names(swapFavorites(list, list[1].url, list[3].url))).toBe("adcb");
  expect(swapFavorites(list, list[0].url, "https://missing/")).toBe(list);
  expect(names(list)).toBe("abcd");
});

test("entries without a description show their host", () => {
  expect(withSummary(custom).desc).toBe("example.com");
  const described = { ...custom, desc: "有简介" };
  expect(withSummary(described)).toBe(described);
});

describe("default favorites", () => {
  const retired: Favorite = {
    url: "https://www.dmxq.fun/",
    name: "大米星球",
    desc: "大米星球-最新Netflix新剧_韩国电影免费在线观看",
  };
  const defaults = sites.slice(0, 2);

  test("a retired default is dropped, whatever its group", () => {
    expect(dropRetired([custom, retired])).toEqual([custom]);
    expect(dropRetired([{ ...retired, category: "study" }])).toEqual([]);
  });

  test("entries the user added or edited at the same address stay", () => {
    const edited = [
      { ...retired, name: "看电影" },
      { ...retired, desc: "" },
    ];
    expect(dropRetired(edited)).toEqual(edited);
  });

  test("an untouched copy of the defaults is recognised", () => {
    expect(isDefaultList(parseFavorites(defaults), defaults)).toBe(true);
    expect(
      isDefaultList(dropRetired([defaults[0], retired, defaults[1]]), defaults),
    ).toBe(true);
  });

  test("any change by the user makes the list their own", () => {
    expect(isDefaultList([], defaults)).toBe(false);
    expect(isDefaultList(defaults.slice(1), defaults)).toBe(false);
    expect(isDefaultList([defaults[1], defaults[0]], defaults)).toBe(false);
    expect(isDefaultList([...defaults, custom], defaults)).toBe(false);
    expect(
      isDefaultList([{ ...defaults[0], category: "tools" }, defaults[1]], defaults),
    ).toBe(false);
  });
});
