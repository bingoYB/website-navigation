/** @jest-environment jsdom */

import { sticks } from "../../data/sticks";
import taxonomy from "../../scripts/taxonomy-v2.json";
import { numeral } from "../../utils/numeral";
import {
  categoryOf,
  clauses,
  drawStick,
  keepStick,
  keptStick,
  stickTitle,
  wrapText,
} from "../../utils/sticks";

test("each stick points at a group of its own", () => {
  // The vocabulary, not the live catalog: groups can change there any day, and
  // a stick without its group is left out when drawing.
  const vocabulary = taxonomy.categories.flatMap(({ id, groups }) =>
    groups.map(({ slug }) => id + "/" + slug),
  );
  const groups = sticks.map(({ group }) => group);
  expect(new Set(groups).size).toBe(groups.length);
  expect(groups.filter((group) => !vocabulary.includes(group))).toEqual([]);
});

test("numbers stay as printed on the pictures people saved", () => {
  expect(sticks[0].group).toBe("tools/ai");
  expect(sticks[17].group).toBe("dev/devtools");
  expect(sticks[30].group).toBe("study/typing");
  expect(sticks[45].group).toBe("films/fun");
  expect(categoryOf(46)).toBe("films");
});

test.each(sticks)("the texts of $name are complete", (stick) => {
  const { name, verse, source, todo, says } = stick;
  for (const clause of clauses(name)) expect(clauses(verse)).toContain(clause);
  expect(verse).toMatch(/[。？]$/);
  expect(source).toMatch(/《.+》|题/);
  // Fits beside 宜 on the paper.
  expect(todo.length).toBeLessThanOrEqual(7);
  // Three lines on the picture, and no fortune-telling.
  expect(says.length).toBeLessThanOrEqual(48);
  expect(says).toMatch(/。$/);
  expect(todo + says).not.toMatch(/吉|凶|运势|财运|桃花运/);
});

test("numerals up to ninety-nine", () => {
  expect([1, 9, 10, 11, 20, 46, 99].map(numeral)).toEqual([
    "一",
    "九",
    "十",
    "十一",
    "二十",
    "四十六",
    "九十九",
  ]);
  expect([0, -1, 100, NaN].map(numeral)).toEqual(["", "", "", ""]);
  expect(stickTitle(46)).toBe("第四十六签");
});

test("a draw never repeats the stick in hand", () => {
  expect(drawStick([1, 2, 3], 1, () => 0)).toBe(2);
  expect(drawStick([1, 2, 3], 3, () => 0.999)).toBe(2);
  expect(drawStick([1, 2, 3], undefined, () => 0)).toBe(1);
  // Unless it is the only one.
  expect(drawStick([5], 5, () => 0.5)).toBe(5);
});

test("the last stick is kept for the day", () => {
  expect(keptStick("2026-12-25")).toBeUndefined();
  keepStick("2026-12-25", 46);
  expect(keptStick("2026-12-25")).toBe(46);
  expect(keptStick("2026-12-26")).toBeUndefined();
  for (const value of ["", "{", "null", '{"day":"2026-12-25","number":999}']) {
    localStorage.setItem("ask.v1", value);
    expect(keptStick("2026-12-25")).toBeUndefined();
  }
});

const wrap = (text: string, limit: number) =>
  wrapText(text, limit * 10, (line) => [...line].length * 10);

test("lines are balanced, of whole words, and keep their punctuation", () => {
  expect(wrap("五分钟就好。", 10)).toEqual(["五分钟就好。"]);
  // Not one full line and a short one, nor 动 and 手 on two.
  expect(wrap("底子好，怎么修都好看。动手之前，先留一张原图。", 19)).toEqual([
    "底子好，怎么修都好看。",
    "动手之前，先留一张原图。",
  ]);
  expect(wrap("用着顺手，就给人家点个 Star。", 14).at(-1)).toMatch(/Star。$/);
});

test.each(["words", "characters"])("every remark breaks at %s", (unit) => {
  const { Segmenter } = Intl;
  // Older browsers cannot tell words apart.
  if (unit === "characters") Object.assign(Intl, { Segmenter: undefined });
  try {
    for (const { says } of sticks) {
      const lines = wrap(says, 19);
      expect(lines.join("").replace(/ /g, "")).toBe(says.replace(/ /g, ""));
      expect(lines.length).toBeLessThanOrEqual(3);
      for (const line of lines) {
        expect(line).not.toMatch(/^[，。、：；？」』》）]|[「『《（]$/);
        expect([...line].length).toBeLessThanOrEqual(19);
      }
    }
  } finally {
    Object.assign(Intl, { Segmenter });
  }
});
