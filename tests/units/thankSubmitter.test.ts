import { readFileSync } from "node:fs";
import lib from "../../scripts/thanks-lib.cjs";
import { repoUrl } from "../../utils/config";

const { MARKER, isAccepted, issueUrls, findListing, starCommand, thanksComment } = lib;
const repo = new URL(repoUrl).pathname.slice(1);

const issue = {
  state: "closed",
  state_reason: "completed",
  title: "网站自荐｜示例",
  user: { login: "someone", type: "User" },
  labels: [],
};
const site = (name: string, url: string) => ({ name, url });
const tree = [
  { id: "often", title: "常用推荐", listed: false, sub: [{ item: [site("隐藏", "https://hidden.example/")] }] },
  {
    id: "tools",
    title: "工具",
    listed: true,
    sub: [
      {
        item: [
          site("示例", "https://www.example.com/"),
          site("甲", "https://multi.example/a"),
          site("乙", "https://multi.example/b"),
          site("开源项目", "https://github.com/someone/project"),
        ],
      },
    ],
  },
];
const found = (...urls: string[]) => findListing(urls, tree)?.name ?? null;

test("accepted recommendations are recognized with or without the form's label", () => {
  for (const title of ["网站自荐｜示例", "【网站推荐】示例", "提交网站：示例", "生活工具自荐：示例"])
    expect(isAccepted({ ...issue, title }, "owner")).toBe(true);
  expect(
    isAccepted({ ...issue, title: "Example", labels: [{ name: "site-submission" }] }, "owner"),
  ).toBe(true);
});

test("everything else is left alone", () => {
  for (const patch of [
    { state: "open", state_reason: null },
    { state_reason: "not_planned" },
    { title: "首页打不开" },
    { user: { login: "github-actions[bot]", type: "Bot" } },
    { user: { login: "Owner", type: "User" } },
    { user: null },
    { pull_request: {} },
  ])
    expect(isAccepted({ ...issue, ...patch }, "owner")).toBe(false);
});

test("addresses are read without the punctuation around them", () => {
  expect(issueUrls('网址：https://a.example/x?y=1。另见 <https://b.example/>、"https://c.example/\\",')).toEqual([
    "https://a.example/x?y=1",
    "https://b.example/",
    "https://c.example/",
  ]);
  expect(issueUrls(null)).toEqual([]);
});

test("the listing is found by address, then by an unambiguous host", () => {
  expect(found("https://example.com")).toBe("示例");
  expect(found("https://example.com/demo?from=nav")).toBe("示例");
  expect(found("https://multi.example/b/")).toBe("乙");
  expect(found("https://multi.example/c")).toBeNull();
  expect(found("https://github.com/another/project")).toBeNull();
  expect(found("https://hidden.example/")).toBeNull();
  expect(found()).toBeNull();
});

test("the reply names the listing and asks the user before an agent stars", () => {
  const text = thanksComment({ name: "a*b @team", category: tree[1] }, repo);
  expect(text.startsWith(MARKER)).toBe(true);
  expect(text).toContain("a\\*b @\u200bteam");
  expect(text).toContain("https://nav.imbingo.top/nav/tools");
  expect(text).toContain(repoUrl);
  expect(text).toContain("用户同意后再运行");
  expect(text).toContain(starCommand(repo));
});

test("the form and both READMEs give agents the same command", () => {
  for (const file of [".github/ISSUE_TEMPLATE/site-submission.yml", "README.md", "README.en.md"])
    expect(readFileSync(file, "utf8")).toContain(starCommand(repo));
});
