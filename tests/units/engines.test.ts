import fs from "node:fs";
import path from "node:path";
import catalog from "../../data/catalog.json";
import {
  aiPrompt,
  aiUrl,
  listed,
  maxListed,
  maxTask,
} from "../../utils/aiPrompt";
import {
  assistants,
  engineAction,
  searchEngines,
} from "../../utils/engines";

const engine = (name: string) => searchEngines.find((e) => e.name === name)!;

describe("search engines", () => {
  test("the assistants come last, so that Enter keeps its first engine", () => {
    expect(searchEngines.map(({ name }) => name)).toEqual([
      "百度",
      "必应",
      "Google",
      "GitHub",
      "知乎",
      "哔哩哔哩",
      "秘塔",
      "Kimi",
      "ChatGPT",
    ]);
    expect(assistants.map(({ name }) => name)).toEqual([
      "秘塔",
      "Kimi",
      "ChatGPT",
    ]);
    expect(assistants.every(({ maxUrl }) => maxUrl > 0)).toBe(true);
  });

  test("every icon is a file of the site", () => {
    for (const { icon } of searchEngines)
      expect(fs.existsSync(path.join("public", icon))).toBe(true);
  });

  test("text goes at the end of the address, whatever it holds", () => {
    for (const { searchUrl } of searchEngines) {
      const url = new URL(searchUrl + encodeURIComponent("a&b=c #1 去背景"));
      expect([...url.searchParams.values()].at(-1)).toBe("a&b=c #1 去背景");
      expect(url.hash).toBe("");
    }
  });

  test("says what choosing an engine does", () => {
    expect(engineAction(engine("百度"))).toBe("百度搜索");
    expect(engineAction(engine("秘塔"))).toBe("问秘塔");
    expect(engineAction(engine("Kimi"))).toBe("问 Kimi");
  });
});

describe("the question of 让 AI 帮我选", () => {
  const choice = {
    title: "图片处理",
    sites: [
      { name: "图片背景消除", url: "https://www.remove.bg/zh/" },
      { name: "坏了", url: "https://broken.example/", disabled: true },
      { name: "旧站", url: "http://old.example/a" },
    ],
  };

  test("names the task and the working sites", () => {
    const prompt = aiPrompt(choice, "  把背景\n去掉 ");
    expect(prompt.split("\n")).toEqual([
      "我想办的事：把背景 去掉",
      expect.stringMatching(/「图片处理」.*2 到 3 个.*适合.*免费版.*限制/),
      "",
      "1. remove.bg www.remove.bg/zh",
      "2. 旧站 http://old.example/a",
    ]);
    expect(aiPrompt(choice)).toMatch(/^我想找「图片处理」方面的网站/);
  });

  test("lists 20 sites at most", () => {
    const sites = Array.from({ length: 30 }, (_, i) => ({
      name: "站" + i,
      url: `https://${i}.example/`,
    }));
    expect(listed({ title: "多", sites })).toHaveLength(maxListed);
    expect(aiPrompt({ title: "多", sites }).split("\n").at(-1)).toBe(
      "20. 站19 19.example",
    );
  });

  test("the address of every group fits every assistant", () => {
    const task = "想".repeat(maxTask);
    for (const { sub } of catalog)
      for (const { title, item } of sub)
        for (const assistant of assistants) {
          const url = aiUrl(assistant, { title, sites: item }, task);
          expect(url.length).toBeLessThanOrEqual(assistant.maxUrl);
          // Without a long task nothing has to go.
          expect(aiUrl(assistant, { title, sites: item })).toBe(
            assistant.searchUrl +
              encodeURIComponent(aiPrompt({ title, sites: item })),
          );
        }
  });

  test("a list that is too long loses its last sites", () => {
    const sites = Array.from({ length: 20 }, (_, i) => ({
      name: "网站" + i,
      url: `https://${"很长".repeat(20)}.example/${i}`,
    }));
    const url = aiUrl(engine("Kimi"), { title: "长", sites });
    const text = new URL(url).searchParams.get("prefill_prompt")!;
    expect(url.length).toBeLessThanOrEqual(engine("Kimi").maxUrl);
    expect(text).toContain("1. 网站0 ");
    expect(text).not.toContain("20. 网站19 ");
  });
});
