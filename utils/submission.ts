// Shared by the submit dialog and the Cloudflare Pages Function.
// Keep this file free of browser- or Node-only APIs.
import { topCategories } from "../data/taxonomy";

// Same order as .github/ISSUE_TEMPLATE/site-submission.yml.
export const categoryOptions: readonly string[] = [
  ...topCategories.map((category) => category.title),
  "不确定",
];
// Titles that pages built before the taxonomy may still send.
const renamedCategories = new Map([
  ["学习", "知识"],
  ["影视", "娱乐"],
]);

export type Submission = {
  url: string;
  name: string;
  desc: string;
  category: string;
  note: string;
};

const limits = { url: 2048, name: 40, desc: 200, note: 500 };

const oneLine = (value: unknown) =>
  String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const multiLine = (value: unknown) =>
  String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** Validates raw input. Returns the cleaned submission or a Chinese error message. */
export function parseSubmission(
  input: Record<string, unknown>,
): { ok: true; value: Submission } | { ok: false; error: string } {
  const value: Submission = {
    url: oneLine(input.url),
    name: oneLine(input.name),
    desc: multiLine(input.desc),
    category: oneLine(input.category) || "不确定",
    note: multiLine(input.note),
  };
  let url: URL;
  try {
    url = new URL(value.url);
  } catch {
    return { ok: false, error: "请填写完整网址，例如 https://example.com/" };
  }
  if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes("."))
    return { ok: false, error: "网址需以 http:// 或 https:// 开头" };
  if (url.username || url.password)
    return { ok: false, error: "网址不能包含账号密码" };
  value.url = url.href;
  if (value.url.length > limits.url) return { ok: false, error: "网址过长" };
  if (!value.name) return { ok: false, error: "请填写网站名称" };
  if (value.name.length > limits.name)
    return { ok: false, error: `名称不超过 ${limits.name} 个字` };
  if (value.desc.length < 6) return { ok: false, error: "简介至少 6 个字" };
  if (value.desc.length > limits.desc)
    return { ok: false, error: `简介不超过 ${limits.desc} 个字` };
  if (value.note.length > limits.note)
    return { ok: false, error: `补充说明不超过 ${limits.note} 个字` };
  value.category = renamedCategories.get(value.category) ?? value.category;
  if (!categoryOptions.includes(value.category)) value.category = "不确定";
  return { ok: true, value };
}

// Render user text inertly: no mentions, links, images or HTML in the issue.
export function inert(text: string): string {
  return text
    .replace(/[\\`*_{}[\]()<>#+!|~]/g, (c) => "\\" + c)
    .replace(/@/g, "@\u200b")
    .replace(/^(\s*)([-=]{3,})/gm, "$1\\$2");
}

export function issueTitle(s: Submission): string {
  return "网站自荐｜" + s.name;
}

/** Same headings as .github/ISSUE_TEMPLATE/site-submission.yml. */
export function issueBody(s: Submission, extra: string[] = []): string {
  return [
    "### 网址",
    "",
    "<" + s.url.replace(/[<>\s]/g, encodeURIComponent) + ">",
    "",
    "### 网站名称",
    "",
    inert(s.name),
    "",
    "### 网站简介",
    "",
    inert(s.desc),
    "",
    "### 建议分类",
    "",
    s.category,
    "",
    "### 补充说明",
    "",
    s.note ? inert(s.note) : "_No response_",
    "",
    "---",
    ...extra,
    "<sub>来自仙人指路在线提交。收录后会在导航中展示，感谢推荐。</sub>",
    "",
  ].join("\n");
}

/** Comparable form of a URL: no scheme, no www, no trailing slash, no hash. */
export function urlKey(value: string): string {
  try {
    const url = new URL(value);
    const path = url.pathname.replace(/\/+$/, "");
    return (url.hostname.replace(/^www\./, "") + path + url.search).toLowerCase();
  } catch {
    return value.toLowerCase();
  }
}
