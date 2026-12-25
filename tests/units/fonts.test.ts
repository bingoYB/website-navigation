import fs from "node:fs";
import path from "node:path";
import { poems } from "../../data/poems";
import { sticks } from "../../data/sticks";
import { solarTerms } from "../../utils/almanac";
import { topCategories } from "../../data/taxonomy";

const css = fs.readFileSync(
  path.join(__dirname, "../../styles/fonts.css"),
  "utf8",
);
const covered = new Set(
  Array.from(css.matchAll(/U\+([0-9a-f]+)/g), ([, code]) =>
    String.fromCodePoint(parseInt(code, 16)),
  ),
);
const missing = (text: string) =>
  [...text].filter((char) => !covered.has(char)).join("");

test("the subset fonts cover every couplet, seal and page title", () => {
  for (const { lines, author, title } of Object.values(poems))
    expect(missing(lines.join("") + author + title)).toBe("");
  expect(missing(solarTerms.join(""))).toBe("");
  expect(missing(topCategories.map(({ title }) => title).join(""))).toBe("");
  expect(missing("常用网站今日指路按任务找专题与文章导航0123456789:")).toBe("");
  // Inner pages: index titles, volume numbers, seals and the 404 couplet.
  expect(missing("网站专题网站介绍我的收藏管理后台")).toBe("");
  expect(missing("上一卷下一卷一二三四五六七八九十问答锦囊")).toBe("");
  expect(missing("相关专题同类网站同类问题最近访问")).toBe("");
  expect(missing("关于本站友情链接站内分类")).toBe("");
  expect(missing("设置起始页推广合作问路签")).toBe("");
  expect(missing("只在此山中云深不知处贾岛寻隐者不遇")).toBe("");
});

test("the verses of the sticks and what is written around them are covered", () => {
  // Punctuation is not drawn on the paper; Latin letters use the next font.
  for (const { verse, source, todo } of sticks)
    expect(missing((verse + source + todo).replace(/[，。；？ -~]/g, ""))).toBe(
      "",
    );
  expect(missing("想问哪一路摇签中仙人说宜四十六支签")).toBe("");
});
