import type { Site } from "../data/schema";

// Runs on every key press in the browser and inside the Cloudflare Worker:
// no dependencies, no network, no model.

const normalize = (s: string) => s.normalize("NFKC").toLowerCase().trim();

type Row = {
  site: Site;
  name: string;
  /** Name, address, description and tag: what the strict tier always matched. */
  text: string;
  /** The search words of data/keywords.ts. */
  words: string;
};

const maxLoose = 8;
/** Longer texts are pasted, not asked: only their start is looked at. */
const maxSentence = 120;

/**
 * Search over the given sites. Results come in tiers:
 * 1. every word of the query is in the name, address, description or tag;
 * 2. the same, counting the site's search words as well;
 * 3. sites that match the telling parts of a sentence, best first, at most 8.
 *
 * keywordsOf: extra words per site address, see data/keywords.ts. Without it
 * (filters over a list the visitor already sees) the third tier only shows up
 * when nothing else matches.
 */
export function createSearch(
  sites: Site[],
  keywordsOf?: (url: string) => string,
) {
  const unique = new Map(
    sites.filter((site) => !site.disabled).map((site) => [site.url, site]),
  );
  const index = Array.from(
    unique.values(),
    (site): Row => ({
      site,
      name: normalize(site.name),
      text: normalize([site.name, site.url, site.desc, site.tag].join(" ")),
      words: normalize(keywordsOf?.(site.url) ?? ""),
    }),
  );
  // Built on the first sentence: most lists are only ever filtered.
  let loose: ((key: string) => Row[]) | undefined;

  return (query: string): Site[] => {
    const key = normalize(query);
    if (!key) return [];
    const words = key.split(/\s+/);
    const rank = ({ name }: Row) =>
      name === key ? 0 : name.includes(key) ? 1 : 2;
    const strict: Row[] = [];
    const byWords: Row[] = [];
    for (const row of index) {
      if (words.every((word) => row.text.includes(word))) strict.push(row);
      else if (
        row.words &&
        words.every(
          (word) => row.text.includes(word) || row.words.includes(word),
        )
      )
        byWords.push(row);
    }
    const found = [...strict.sort((a, b) => rank(a) - rank(b)), ...byWords];
    if (keywordsOf || !found.length) {
      loose ??= createLoose(index);
      const seen = new Set(found);
      for (const row of loose(key.slice(0, maxSentence)))
        if (!seen.has(row)) found.push(row);
    }
    return found.map((row) => row.site);
  };
}

/* ---- Sentences ---------------------------------------------------------- */

const set = (words: string) => new Set(words.split(" "));

// Phrases that say nothing about the task. Cut out before the split, because
// the segmenter breaks them up differently from browser to browser.
const filler = new RegExp(
  "有没有|是不是|能不能|可不可以|会不会|要不要|值不值得|值不值|好不好|" +
    "帮我|帮忙|给我|麻烦|请问|我想要|我想|我要|想要|想找|" +
    "怎么样|怎么办|怎么|怎样|如何|为什么|为啥|什么时候|什么|啥|" +
    "哪里|哪儿|哪个|哪些|哪家|哪种|多少钱|多少|几个|" +
    "一个|一下|一些|一点|一份|一张|一首|一篇|一段|一句|一种|一款|" +
    "可以|能够|需要|应该|不知道|自己|别人|这个|那个|这种|那种|" +
    "好用的|好用|比较好|最好的|最好|时候|看看|的(?![地士])",
  "g",
);

// Single words without a task in them, dropped after the split.
const particles =
  "的 了 吗 呢 吧 啊 呀 么 嘛 我 你 您 他 她 它 这 那 个 是 在 和 与 给 把 被 让";
const stop = set(
  `${particles} 我们 你们 或 及 用 有 没 没有 要 想 能 会 该 得 地 不 不会 不能 不用 ` +
    "去 到 从 对 向 往 里 上 下 中 后 前 出 出来 起来 成 变成 掉 放 弄 搞 " +
    "也 就 都 还 再 又 才 先 很 太 更 最 真 好 真的 特别 非常 太多 很多 好多 " +
    "哪 谁 几 份 张 首 篇 款 本 部 条 只 些 点 次 封 台 件 句 段 种 " +
    "每天 一天 几天 一次 几次 最近 现在 以前 以后 周末 晚上 在家 家里 " +
    "感觉 觉得 一般 经常 总是 老是 一直 突然 直接 " +
    "简单 方便 快速 靠谱 正规 合适 专业 因为 如果 然后 还是 或者 但是 " +
    "the a an of to for and in on is how what i my me",
);
// Without the segmenter 下 may be half of 下载: only drop what is safe alone.
const stopCharacters = set(particles);

// Fit hundreds of sites: no evidence alone, only next to another word.
const generic = set(
  "网站 网址 网页版 网上 工具 软件 平台 应用 程序 app 免费 在线 推荐 介绍 " +
    "好看 技术 名字 东西 地方 方法 办法 今天 明天 今日 几点 上班 下班 " +
    "www com cn",
);

// Single characters that are a subject or a task of their own.
const telling = set(
  "书 药 菜 歌 病 车 房 饭 字 诗 猫 狗 卖 租 修 寄 剪 录 译 听",
);

/** A word of the query, its place, and how many characters it counts for. */
type Unit = { text: string; at: number; width: number; latin: boolean };

const tokenRun = /[a-z0-9]+|\p{Script=Han}+/gu;
const isLatin = (text: string) => /^[a-z0-9]/.test(text);

let segmenter: Intl.Segmenter | undefined;
const canSplit = () => typeof Intl.Segmenter === "function";

/**
 * Words of a run of Chinese characters. Without Intl.Segmenter these are the
 * single characters, and the lookup of neighbours below works on their pairs.
 */
function split(run: string): string[] {
  if (!canSplit()) return Array.from(run);
  segmenter ??= new Intl.Segmenter("zh", { granularity: "word" });
  return Array.from(segmenter.segment(run), (part) => part.segment);
}

function unitsOf(key: string): Unit[] {
  const units: Unit[] = [];
  const dropped = canSplit() ? stop : stopCharacters;
  const blank = (phrase: string) => " ".repeat(phrase.length);
  for (const match of key.replace(filler, blank).matchAll(tokenRun)) {
    let at = match.index;
    const latin = isLatin(match[0]);
    for (const text of latin ? [match[0]] : split(match[0])) {
      const width = latin ? Math.min(text.length, 2) : text.length;
      if (!dropped.has(text)) units.push({ text, at, width, latin });
      at += text.length;
    }
  }
  return units;
}

/** Latin words set apart from the Chinese around them. */
const spaced = (text: string) => (text.match(tokenRun) ?? []).join(" ");

// What a match counts, by the place it is found in.
const weights = { name: 3, word: 2.5, inWord: 1.8, text: 1 };
/** What a word of the query that no site holds counts against every site, 0 to 1. */
const unknown = 0.65;
const unknownCharacter = 0.15;
/** Pairs that cut a word of the query in two. */
const cutShare = 0.5;
/** Verb and object that stand apart in the query. */
const apartShare = 0.7;
/** The longest run of neighbouring words looked up as one, in characters. */
const longestRun = 6;

/**
 * Whether a site is worth showing. Score: the characters that match, times the
 * weight of the place and how rare the word is (0 to 1).
 * Cover: the share of the telling parts of the query that match. The usual case
 * needs some of both; a query of one plain word is short of score, a long story
 * is short of cover.
 */
const passes = (score: number, cover: number) =>
  (score >= 2.1 && cover >= 0.3) ||
  (score >= 1 && cover >= 0.7) ||
  (score >= 3.9 && cover >= 0.2);
/** Of the best score: anything further behind is noise next to it. */
const minShare = 0.4;

const addRow = (map: Map<string, number[]>, key: string, i: number) => {
  const rows = map.get(key);
  if (!rows) map.set(key, [i]);
  else if (rows[rows.length - 1] !== i) rows.push(i);
};

const placesOf = ({ at, width }: Unit) =>
  Array.from({ length: width }, (_, n) => at + n);

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** The third tier: the rows that best cover the telling parts of a sentence. */
function createLoose(index: Row[]) {
  // Rows by Latin word, by pair of Chinese characters and by telling character.
  const postings = new Map<string, number[]>();
  // Rows by whole search word.
  const vocabulary = new Map<string, number[]>();
  const rows = index.map((row, i) => {
    // Every address holds its protocol: it would hide who is about HTTPS.
    const text = row.text.replace(/https?:\/\//, "");
    for (const [run] of `${text} ${row.words}`.matchAll(tokenRun)) {
      if (isLatin(run)) addRow(postings, run, i);
      else
        for (let at = 0; at < run.length; at++) {
          if (telling.has(run[at])) addRow(postings, run[at], i);
          if (at) addRow(postings, run.slice(at - 1, at + 1), i);
        }
    }
    for (const word of row.words.split(" "))
      if (/\p{Script=Han}/u.test(word)) addRow(vocabulary, word, i);
    return {
      text,
      name: ` ${spaced(row.name)} `,
      // "ai写代码" holds the words "ai" and "写代码".
      words: ` ${spaced(row.words)} `,
    };
  });

  // 1 for what a single row holds, whatever the length of the list.
  const rarityOf = (count: number) =>
    Math.log((rows.length + 1) / (count + 0.5)) /
    Math.log((rows.length + 1) / 1.5);

  const rowsWith = (gram: string): number[] => {
    if (isLatin(gram)) {
      const exact = postings.get(gram);
      if (exact || gram.length < 3) return exact ?? [];
      const starting = new Set<number>();
      for (const [word, found] of postings)
        if (word.startsWith(gram)) found.forEach((i) => starting.add(i));
      return Array.from(starting);
    }
    const found = postings.get(gram.slice(0, 2)) ?? [];
    if (gram.length <= 2) return found;
    return found.filter(
      (i) => rows[i].text.includes(gram) || rows[i].words.includes(gram),
    );
  };

  const weigh = ({ name, words }: (typeof rows)[number], gram: string) => {
    // A Latin word may be cut short, but not start in the middle of another.
    const part = isLatin(gram) ? ` ${gram}` : gram;
    if (name.includes(part)) return weights.name;
    if (words.includes(` ${gram} `)) return weights.word;
    return words.includes(part) ? weights.inWord : weights.text;
  };

  return (key: string): Row[] => {
    const units = unitsOf(key);
    const chinese = units.filter((unit) => !unit.latin);

    // All of this is per character of the query, so that overlapping matches
    // count once, with the best of them.
    const possible = new Array<number>(key.length).fill(0);
    const known = new Array<number>(key.length).fill(0);
    const matches = new Map<number, { value: number[]; cover: number[] }>();
    const raise = (list: number[], at: number, value: number) => {
      list[at] = Math.max(list[at], value);
    };
    const apply = (
      gram: string,
      found: number[] | undefined,
      places: number[],
      share = 1,
    ) => {
      if (!found?.length) return;
      const rarity = share * rarityOf(found.length);
      for (const i of found) {
        let match = matches.get(i);
        if (!match) {
          match = {
            value: new Array<number>(key.length).fill(0),
            cover: new Array<number>(key.length).fill(0),
          };
          matches.set(i, match);
        }
        const value = rarity * weigh(rows[i], gram);
        for (const at of places) {
          raise(match.value, at, value);
          raise(match.cover, at, rarity);
        }
      }
      if (share > cutShare) for (const at of places) raise(known, at, rarity);
    };

    for (const unit of units) {
      if (generic.has(unit.text)) continue;
      const single = unit.text.length === 1 && !telling.has(unit.text);
      for (const at of placesOf(unit))
        possible[at] = single ? unknownCharacter : unknown;
      if (unit.latin) apply(unit.text, rowsWith(unit.text), placesOf(unit));
    }

    // Neighbouring words, also with filler or a Latin word in between.
    for (let from = 0; from < chinese.length; from++) {
      let gram = "";
      let content = false;
      const places: number[] = [];
      for (const unit of chinese.slice(from, from + longestRun)) {
        gram += unit.text;
        if (gram.length > longestRun) break;
        places.push(...placesOf(unit));
        content ||= !generic.has(unit.text);
        if (content && !generic.has(gram)) apply(gram, rowsWith(gram), places);
      }
    }

    // Verb and object, apart or the other way round: 视频怎么剪 is 剪视频.
    // Without the segmenter every unit is one character, and this only guesses.
    for (const verb of canSplit() ? chinese : []) {
      if (verb.text.length > 1) continue;
      for (const object of chinese) {
        if (object === verb) continue;
        const word = [
          verb.text + object.text,
          object.text + verb.text,
        ].find((candidate) => vocabulary.has(candidate));
        if (!word) continue;
        const places = [...placesOf(verb), ...placesOf(object)];
        apply(word, vocabulary.get(word), places, apartShare);
      }
    }

    // Pairs that cut a word in two: 租房子 is close to 租房.
    const text = chinese.map((unit) => unit.text).join("");
    const textPlaces = chinese.flatMap(placesOf);
    for (let at = 0; at + 1 < text.length; at++) {
      const places = textPlaces.slice(at, at + 2);
      if (places.some((place) => possible[place])) {
        const pair = text.slice(at, at + 2);
        if (!generic.has(pair)) apply(pair, rowsWith(pair), places, cutShare);
      }
    }

    // Whole search words that hold filler: 怎么读, 什么意思.
    const unitPlaces = units.flatMap(placesOf);
    for (const [word, found] of vocabulary) {
      const from = key.indexOf(word);
      if (from < 0) continue;
      const to = from + word.length;
      const places = unitPlaces.filter((at) => at >= from && at < to);
      apply(spaced(word), found, places);
    }

    const total = sum(possible.map((most, at) => most && (known[at] || most)));
    if (!total) return [];
    const ranked = Array.from(matches, ([i, { value, cover }]) => ({
      i,
      score: sum(value),
      cover: sum(cover) / total,
    })).sort((a, b) => b.score - a.score || a.i - b.i);
    return ranked
      .filter(
        ({ score, cover }) =>
          passes(score, cover) && score >= ranked[0].score * minShare,
      )
      .slice(0, maxLoose)
      .map(({ i }) => index[i]);
  };
}
