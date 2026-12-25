// Draws the 1200×630 pictures shown when 问路签, a topic or an article is shared,
// and records the title on each in data/share.json. Run it after adding one or
// changing its title:
//
//   npm pack @expo-google-fonts/noto-serif-sc && tar xzf *.tgz   (~70 MB, any temp dir)
//   node scripts/make-share.mjs <temp dir>/package
//
// Pages whose title is not recorded use public/brand/share.png instead, so
// forgetting this never shows an outdated picture (see utils/share.ts).
import fs from "node:fs";
import path from "node:path";

// Pango picks the system's fonts over `fontfile` on macOS unless told so before
// sharp loads it.
process.env.PANGOCAIRO_BACKEND = "fontconfig";
const { default: sharp } = await import("sharp");

const source = process.argv[2];
if (!source)
  throw new Error("Usage: node scripts/make-share.mjs <font package>");
const root = path.resolve(import.meta.dirname, "..");
const file = (...parts) => path.join(root, ...parts);
const width = 1200;
const height = 630;
const margin = 84;

const fonts = {
  Bold: path.join(source, "700Bold/NotoSerifSC_700Bold.ttf"),
  Medium: path.join(source, "500Medium/NotoSerifSC_500Medium.ttf"),
};

/** Text as a transparent picture; `leading` is extra space between its lines. */
async function text(
  content,
  { size, weight, color, spacing = 0, leading = 0 },
) {
  const escaped = content.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return sharp({
    text: {
      text: `<span foreground="${color}" letter_spacing="${spacing * 1024}">${escaped}</span>`,
      font: `Noto Serif SC ${weight} ${size}`,
      fontfile: fonts[weight],
      spacing: leading,
      rgba: true,
      dpi: 72,
    },
  })
    .png()
    .toBuffer();
}

// Width in full-width characters, close enough to choose where to break.
const units = (line) =>
  [...line].reduce((sum, c) => sum + (/[\x20-\x7e]/.test(c) ? 0.58 : 1), 0);
const words = new Intl.Segmenter("zh", { granularity: "word" });

/** Breaks between words, into two lines of about the same length. */
function balance(line, limit) {
  if (units(line) <= limit) return [line];
  let best;
  let head = "";
  for (const { segment } of words.segment(line)) {
    head += segment;
    const pair = [head.trim(), line.slice(head.length).trim()];
    const longest = Math.max(...pair.map(units));
    // Neither punctuation nor 的 starts a line.
    if (/^[的，。、：；！？）]/.test(pair[1])) continue;
    if (!best || longest < best.longest) best = { pair, longest };
  }
  return best.pair;
}

/** The largest size that fits; "What is X?" stands on a line of its own. */
function layout(title) {
  const parts = title.split(/(?<=？)(?=.)/);
  for (const size of [76, 68, 60, 52]) {
    const limit = (width - margin * 2) / size;
    const lines = parts.flatMap((part) => balance(part, limit));
    // Three lines of the larger sizes would run into the hills.
    const most = size > 62 ? 2 : 3;
    if (lines.length <= most && lines.every((line) => units(line) <= limit))
      return { size, lines };
  }
  throw new Error("Title too long for a picture: " + title);
}

const sky = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <linearGradient id="g" x2="0" y2="1">
      <stop stop-color="#e6edf5"/><stop offset=".6" stop-color="#f7f9fa"/>
      <stop offset="1" stop-color="#eef3f6"/>
    </linearGradient>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <circle cx="1074" cy="104" r="26" fill="#ffcf33"/>
  </svg>`,
);
// The right end of the painting: hills on the right, open water on the left.
const paintingHeight = 330;
const painting = await sharp(file("public/img/shanshui.webp"))
  .resize({ height: paintingHeight })
  .toBuffer({ resolveWithObject: true })
  .then(({ data, info }) =>
    sharp(data)
      .extract({
        left: info.width - width,
        top: 0,
        width,
        height: paintingHeight,
      })
      .toBuffer(),
  );
const mark = await sharp(file("public/brand/mountain.svg"), { density: 300 })
  .resize({ height: 58 })
  .toBuffer();
const wordmark = await sharp(file("public/brand/wordmark.svg"))
  .resize({ height: 50 })
  .toBuffer();
const background = await sharp(sky)
  .composite([
    { input: painting, left: 0, top: height - paintingHeight },
    { input: mark, left: margin, top: 66 },
    { input: wordmark, left: margin + 74, top: 70 },
  ])
  .png()
  .toBuffer();

const folder = file("public/brand/share");
fs.rmSync(folder, { recursive: true, force: true });
fs.mkdirSync(folder, { recursive: true });
const titles = {};
for (const [type, label] of [
  ["topics", "专题"],
  ["articles", "网站介绍"],
]) {
  for (const name of fs.readdirSync(file("content", type)).sort()) {
    if (!name.endsWith(".md")) continue;
    const slug = name.slice(0, -3);
    const markdown = fs.readFileSync(file("content", type, name), "utf8");
    const title = markdown.match(/^title: *(.+)$/m)[1].replace(/^"|"$/g, "");
    const { size, lines } = layout(title);
    const step = Math.round(size * 1.36);
    const kicker = await text(label, {
      size: 26,
      weight: "Medium",
      color: "#5d6f80",
      spacing: 4,
    });
    const heading = await Promise.all(
      lines.map((line) =>
        text(line, { size, weight: "Bold", color: "#1d2b3a" }),
      ),
    );
    const top = lines.length > 2 ? 178 : 196;
    const output = `${type}-${slug}.jpg`;
    const info = await sharp(background)
      .composite([
        { input: kicker, left: margin, top },
        ...heading.map((input, i) => ({
          input,
          left: margin,
          top: top + 52 + i * step,
        })),
      ])
      .flatten({ background: "#f7f9fa" })
      .jpeg({ quality: 86, mozjpeg: true })
      .toFile(path.join(folder, output));
    titles[`${type}/${slug}`] = title;
    console.log(output, Math.round(info.size / 1024) + " KB");
  }
}

// 问路签: its title beside a stick on a slip of paper.
const slip = { width: 272, height: 424 };
const column = (content, options) => text([...content].join("\n"), options);
const ink = "#2c241b";
const verse = { size: 40, weight: "Bold", color: ink, leading: -7 };
const small = { size: 17, weight: "Medium", color: ink, leading: 2 };
const stamp = { size: 19, weight: "Bold", color: "#fff6ee", leading: -3 };
const drawnSlip = await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${slip.width}" height="${slip.height}">
      <linearGradient id="g" x2="0" y2="1">
        <stop stop-color="#fffbf2"/><stop offset="1" stop-color="#f6ecd6"/>
      </linearGradient>
      <rect width="100%" height="100%" rx="7" fill="url(#g)"/>
      <rect x="9" y="9" width="254" height="406" rx="3" fill="none" stroke="#35566f" stroke-opacity=".5"/>
      <rect x="24" y="350" width="48" height="48" rx="5" fill="#b9382a"/>
    </svg>`,
  ),
)
  .composite([
    { input: await column("借问酒家何处有", verse), left: 192, top: 36 },
    { input: await column("牧童遥指杏花村", verse), left: 128, top: 36 },
    { input: await column("杜牧·清明", small), left: 39, top: 216 },
    { input: await column("仙人", stamp), left: 49, top: 353 },
    { input: await column("指路", stamp), left: 28, top: 353 },
  ])
  .png()
  .toBuffer();
const turned = await sharp(drawnSlip)
  .rotate(4, { background: "#0000" })
  .png()
  .toBuffer();
const shade = await sharp(turned)
  .linear([0, 0, 0, 0.42], [20, 38, 58, 0])
  .extend({ top: 40, bottom: 40, left: 40, right: 40, background: "#0000" })
  .blur(16)
  .png()
  .toBuffer();
await sharp(background)
  .composite([
    { input: shade, left: 742 - 40, top: 74 - 40 + 22 },
    { input: turned, left: 742, top: 74 },
    {
      input: await text("问路签", {
        size: 104,
        weight: "Bold",
        color: "#1d2b3a",
        spacing: 8,
      }),
      left: margin,
      top: 200,
    },
    {
      input: await text("抽一句古诗文，去一个好网站", {
        size: 36,
        weight: "Medium",
        color: "#46586a",
        spacing: 2,
      }),
      left: margin + 4,
      top: 340,
    },
  ])
  .flatten({ background: "#f7f9fa" })
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(path.join(folder, "ask.jpg"));
titles.ask = "问路签";

fs.writeFileSync(
  file("data/share.json"),
  JSON.stringify(titles, null, 2) + "\n",
);
