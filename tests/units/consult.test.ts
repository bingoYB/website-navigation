import { maxQuestion, parseQuestion } from "../../utils/consult";
import { createSearch } from "../../utils/search";

test("a question is one line of limited length", () => {
  expect(parseQuestion("  把图片\n背景\u0000去掉 ")).toBe("把图片 背景 去掉");
  expect(parseQuestion("问".repeat(maxQuestion))).toHaveLength(maxQuestion);
  for (const value of ["", " \n ", "问".repeat(maxQuestion + 1), 1, null, {}])
    expect(parseQuestion(value)).toBeNull();
});

test("the search also matches the extra words of a site", () => {
  const site = { name: "Remove", url: "https://example.com/", desc: "图片工具" };
  expect(createSearch([site])("抠图")).toEqual([]);
  expect(createSearch([site], () => "抠图 去背景")("抠图")).toEqual([site]);
});
