import { readFileSync } from "node:fs";
import {
  categoryOptions,
  inert,
  issueBody,
  issueTitle,
  parseSubmission,
  urlKey,
} from "../../utils/submission";
import { catalogSchema } from "../../data/schema";
import catalog from "../../data/catalog.json";

const valid = {
  url: " https://example.com/tool ",
  name: " 示例 工具 ",
  desc: "一个用来测试的在线工具。",
  category: "工具",
};

test("submission is trimmed and normalized", () => {
  const result = parseSubmission(valid);
  expect(result.ok).toBe(true);
  if (result.ok) {
    expect(result.value.url).toBe("https://example.com/tool");
    expect(result.value.name).toBe("示例 工具");
    expect(result.value.note).toBe("");
  }
});

test("submission rejects bad urls and lengths", () => {
  for (const patch of [
    { url: "javascript:alert(1)" },
    { url: "ftp://example.com/" },
    { url: "https://user:pass@example.com/" },
    { url: "https://localhost/" },
    { name: "" },
    { name: "x".repeat(41) },
    { desc: "太短" },
    { desc: "长".repeat(201) },
    { note: "长".repeat(501) },
  ]) {
    expect(parseSubmission({ ...valid, ...patch }).ok).toBe(false);
  }
});

test("unknown categories fall back to 不确定", () => {
  const result = parseSubmission({ ...valid, category: "<script>" });
  expect(result.ok && result.value.category).toBe("不确定");
});

test("categories follow the top-level taxonomy and the issue form", () => {
  expect(categoryOptions).toEqual([
    "工具", "开发", "设计", "知识", "资讯", "生活", "娱乐", "不确定",
  ]);
  const form = readFileSync(".github/ISSUE_TEMPLATE/site-submission.yml", "utf8");
  const options = form.match(/options: \[([^\]]+)\]/)?.[1].split(",").map((s) => s.trim());
  expect(options).toEqual(categoryOptions);
  expect(Number(form.match(/default: (\d+)/)?.[1])).toBe(categoryOptions.indexOf("不确定"));
  for (const category of categoryOptions) {
    const result = parseSubmission({ ...valid, category });
    expect(result.ok && result.value.category).toBe(category);
  }
  // Pages built before the taxonomy still send the old titles.
  for (const [old, title] of [["影视", "娱乐"], ["学习", "知识"]]) {
    const renamed = parseSubmission({ ...valid, category: old });
    expect(renamed.ok && renamed.value.category).toBe(title);
  }
  const inherited = parseSubmission({ ...valid, category: "constructor" });
  expect(inherited.ok && inherited.value.category).toBe("不确定");
});

test("issue text cannot mention users or inject markdown", () => {
  const text = inert("@octocat ![x](https://t.example/p.png) <img src=x>\n---");
  expect(text).not.toMatch(/@octocat/);
  expect(text).not.toMatch(/!\[/);
  expect(text).not.toMatch(/(^|[^\\])<img/);
  const result = parseSubmission({ ...valid, name: "@team **bold**" });
  if (!result.ok) throw new Error("expected valid");
  expect(issueTitle(result.value)).toBe("网站自荐｜@team **bold**");
  const body = issueBody(result.value);
  expect(body).toContain("### 网址\n\n<https://example.com/tool>");
  expect(body).toContain("@\u200bteam \\*\\*bold\\*\\*");
});

test("url keys ignore scheme, www, trailing slash and hash", () => {
  expect(urlKey("https://www.Example.com/a/#top")).toBe(urlKey("http://example.com/a"));
  expect(urlKey("https://example.com/a?b=1")).not.toBe(urlKey("https://example.com/a"));
});

test("catalog snapshot matches the nav_tree shape", () => {
  const tree = catalogSchema.parse(catalog);
  expect(tree.map((c) => c.id)).toEqual(
    expect.arrayContaining(["often", "study", "life", "films", "tools"]),
  );
  expect(tree.find((c) => c.id === "often")?.listed).toBe(false);
});
