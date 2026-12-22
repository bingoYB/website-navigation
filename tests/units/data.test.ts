import fs from "node:fs";
import path from "node:path";
import drawn from "../../data/share.json";
import { siteSchema } from "../../data/schema";
import { createSearch } from "../../utils/search";
import { guideEntries, guides, resolveGuides } from "../../data/guides";

import webData from "../../data";

describe("test data", () => {
  test("test data search", () => {
    expect(webData.search("http")).not.toBeNull();
    expect(webData.search("http").length).toBeGreaterThan(0);
    expect(webData.search("图虫EXIF查看器")[0].name).toBe("图虫EXIF查看器");
  });
});

const site = { name: "A[B]", url: "https://example.com/", desc: "PDF 翻译" };

test("search treats input literally, normalizes width, and excludes disabled or duplicate URLs", () => {
  const search = createSearch([
    site,
    site,
    { ...site, url: "https://other.org/", disabled: true },
  ]);
  expect(search(" [ ")).toEqual([site]);
  expect(search("  ｐｄｆ 翻译 ")).toEqual([site]);
  expect(search(".*")).toEqual([]);
  expect(search("  ")).toEqual([]);
});

test("schema rejects invalid names, protocols and embedded credentials", () => {
  expect(siteSchema.safeParse(site).success).toBe(true);
  for (const invalid of [
    { name: " " },
    { url: "javascript:void(0)" },
    { url: "https://user:secret@example.org/" },
  ]) {
    expect(siteSchema.safeParse({ ...site, ...invalid }).success).toBe(false);
  }
});

test("published guides have stable unique slugs and distinct targets", () => {
  const slugs = guideEntries.map((g) => g.slug);
  expect(new Set(slugs).size).toBe(slugs.length);
  expect(new Set(guideEntries.map((g) => g.host)).size).toBe(slugs.length);
  slugs.forEach((slug) => expect(slug).toMatch(/^[a-z0-9-]+$/));
  expect(new Set(guides.map((g) => g.site.url)).size).toBe(guides.length);
});

test("guides skip sites that left the catalog instead of failing", () => {
  const warn = jest.fn();
  const doc2x = { name: "Doc2X", url: "https://doc2x.noedgeai.com/", desc: "" };
  const photopea = {
    name: "Photopea",
    url: "https://www.photopea.com/",
    desc: "",
  };
  const found = resolveGuides([{ ...doc2x, disabled: true }, photopea], warn);
  expect(found.map((g) => g.slug)).toEqual(["photopea"]);
  expect(found[0].site).toBe(photopea);
  expect(warn).toHaveBeenCalledTimes(guideEntries.length - 1);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining("doc2x"));
  // A disabled entry does not hide an active one with the same host.
  expect(
    resolveGuides([{ ...doc2x, disabled: true }, doc2x], () => {}).map(
      (g) => g.site,
    ),
  ).toEqual([doc2x]);
  expect(resolveGuides([], () => {})).toEqual([]);
});

test("guide questions are unique and answers cite HTTPS sources", () => {
  expect(new Set(guideEntries.map((g) => g.question)).size).toBe(
    guideEntries.length,
  );
  for (const guide of guideEntries) {
    expect(guide.question).toMatch(/？$/);
    expect(guide.answer.trim()).toBeTruthy();
    expect(new URL(guide.source).protocol).toBe("https:");
    expect(guide.sourceTitle.trim()).toBeTruthy();
  }
});

test("guides carry the day of their last revision", () => {
  for (const { slug, updated } of guideEntries) {
    expect([slug, updated]).toEqual([
      slug,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    ]);
    expect(new Date(updated).toISOString().slice(0, 10)).toBe(updated);
  }
});

test("every recorded share picture exists", () => {
  const folder = path.join(__dirname, "../../public/brand/share");
  expect(
    Object.keys(drawn).map((page) => page.replace("/", "-") + ".jpg"),
  ).toEqual(expect.arrayContaining(fs.readdirSync(folder)));
  for (const page of Object.keys(drawn))
    expect(
      fs.existsSync(path.join(folder, page.replace("/", "-") + ".jpg")),
    ).toBe(true);
});
