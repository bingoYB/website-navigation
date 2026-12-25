import { sticks } from "../data/sticks";
import { numeral } from "./numeral";

/** Clauses of a verse. Set vertically, each takes a column of its own. */
export const clauses = (verse: string) =>
  verse.split(/[，。；？]/).filter(Boolean);

/** The words of a text, each with the punctuation that belongs to it. */
function words(text: string) {
  const segments = Intl.Segmenter
    ? Array.from(
        new Intl.Segmenter("zh", { granularity: "word" }).segment(text),
        ({ segment }) => segment,
      )
    : // Older browsers: single characters, and Latin words.
      text.match(/[\x21-\x7e]+|./gu);
  const parts: string[] = [];
  for (const segment of segments) {
    const joined =
      /^[，。、：；！？」』》）… ]/.test(segment) ||
      /[「『《（]$/.test(parts.at(-1) ?? "");
    if (joined && parts.length) parts[parts.length - 1] += segment;
    else parts.push(segment);
  }
  return parts;
}

/** Lines of whole words and about the same length, none wider than `limit`. */
export function wrapText(
  text: string,
  limit: number,
  measure: (text: string) => number,
) {
  const parts = words(text);
  const wrap = (room: number) => {
    const lines: string[] = [];
    for (const part of parts) {
      const line = (lines.at(-1) ?? "") + part;
      if (lines.length && measure(line.trimEnd()) <= room)
        lines[lines.length - 1] = line;
      else lines.push(part);
    }
    return lines.map((line) => line.trim());
  };
  let lines = wrap(limit);
  const count = lines.length;
  // The narrowest room that still takes as few lines.
  for (let room = limit - 4; room > limit / 2; room -= 4) {
    const next = wrap(room);
    if (next.length > count) break;
    lines = next;
  }
  return lines;
}

/** 第四十六签 */
export const stickTitle = (number: number) => "第" + numeral(number) + "签";

/** Category id of a stick's group. */
export const categoryOf = (number: number) =>
  sticks[number - 1].group.split("/")[0];

/** Draws one of the numbers, and never the same stick twice in a row. */
export function drawStick(
  numbers: readonly number[],
  last?: number,
  random: () => number = Math.random,
) {
  const rest = numbers.filter((number) => number !== last);
  const pool = rest.length ? rest : numbers;
  return pool[Math.floor(random() * pool.length)];
}

const key = "ask.v1";

/** The last stick drawn on this day in this browser. */
export function keptStick(day: string): number | undefined {
  try {
    const kept = JSON.parse(localStorage.getItem(key));
    if (kept?.day === day && sticks[kept.number - 1]) return kept.number;
  } catch {
    // Blocked storage or a damaged value: nothing was kept.
  }
}

export function keepStick(day: string, number: number) {
  try {
    localStorage.setItem(key, JSON.stringify({ day, number }));
  } catch {
    // The stick stays on the page until it is left.
  }
}
