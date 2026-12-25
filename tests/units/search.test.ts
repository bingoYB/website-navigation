import type { Site } from "../../data/schema";
import { createSearch } from "../../utils/search";

const site = (name: string, desc: string, host: string): Site => ({
  name,
  desc,
  url: `https://${host}.example/`,
});
const cutter = site("Cutter", "把照片里的主体留下", "cutter");
const player = site("Player", "播放本地文件", "player");
const editor = site("剪辑台", "处理录像", "editor");
const drive = site("Drive", "存放文件", "drive");
const cooking = site("厨房", "家常菜的做法", "cooking");
// Rarity needs a crowd to stand out from.
const crowd = Array.from({ length: 40 }, (_, n) =>
  site(`Site ${n}`, "普通的页面", `crowd-${n}`),
);
const sites = [cutter, player, editor, drive, cooking, ...crowd];
const words: Record<string, string> = {
  [cutter.url]: "抠图 去背景 ai修图",
  [player.url]: "看视频",
  [editor.url]: "剪视频 加字幕",
};
const keywordsOf = (url: string) => words[url] ?? "";
const names = (found: Site[]) => found.map((s) => s.name);

test("plain matches keep their order and come before the search words", () => {
  const list = [
    site("One", "关于抠图的文章", "one"),
    site("抠图大全", "介绍", "two"),
    site("抠图", "介绍", "three"),
  ];
  const found = createSearch([cutter, ...list], keywordsOf)("抠图");
  expect(names(found)).toEqual(["抠图", "抠图大全", "One", "Cutter"]);
  expect(names(createSearch([cutter, ...list])("抠图"))).toEqual([
    "抠图",
    "抠图大全",
    "One",
  ]);
});

test("a query of several words may match across description and search words", () => {
  const search = createSearch(sites, keywordsOf);
  expect(names(search("照片 抠图"))[0]).toBe("Cutter");
});

test("a sentence is reduced to its telling words", () => {
  const search = createSearch(sites, keywordsOf);
  expect(names(search("帮我把背景去掉"))).toEqual(["Cutter"]);
  expect(names(search("有没有可以抠图的软件"))).toEqual(["Cutter"]);
  // Verb and object apart, and the other way round.
  expect(names(search("视频怎么剪"))[0]).toBe("剪辑台");
  expect(names(search("家常菜怎么烧"))).toEqual(["厨房"]);
});

test("filler and nonsense find nothing", () => {
  const search = createSearch(sites, keywordsOf);
  const queries = ["怎么办", "帮我推荐一个", "免费的软件", "qwxz", "？！", " "];
  for (const query of queries)
    expect([query, names(search(query))]).toEqual([query, []]);
});

test("sentences add to plain matches only with search words", () => {
  const query = "文件 视频";
  expect(names(createSearch(sites)(query))).not.toContain("剪辑台");
  // Nothing matches plainly here, so a plain list falls back to the sentence.
  expect(names(createSearch(sites)("帮我找家常菜"))).toEqual(["厨房"]);
  // 文件 matches plainly: a plain list stops there.
  const plain = createSearch(sites)("文件");
  expect(names(plain)).toEqual(["Player", "Drive"]);
});

test("adds at most eight sites for a sentence, and none twice", () => {
  const many = Array.from({ length: 20 }, (_, n) =>
    site(`S${n}`, "介绍", `many-${n}`),
  );
  const search = createSearch([...many, ...crowd], (url) =>
    url.includes("many") ? "抠图" : "",
  );
  expect(search("帮我抠图")).toHaveLength(8);
  expect(search("抠图")).toHaveLength(20);
});

test("a short list of sites is held to the same bar", () => {
  const own = [cutter, player, drive];
  expect(names(createSearch(own)("帮我找照片"))).toEqual(["Cutter"]);
  expect(createSearch(own)("明天去钓鱼")).toEqual([]);
});

test("a very long text does not stall the search", () => {
  const search = createSearch(sites, keywordsOf);
  const start = performance.now();
  search("帮我把背景去掉".repeat(5000));
  expect(performance.now() - start).toBeLessThan(1000);
});
