// Draws public/brand/badge.png, the badge that listed sites can put on their
// pages (shown at 168×48, stored at twice the size). Sites embed this address:
// keep the file name and the proportions. Needs the same font package as
// scripts/make-share.mjs:
//
//   node scripts/make-badge.mjs <temp dir>/package
import path from "node:path";

// See scripts/make-share.mjs: must be set before sharp loads Pango.
process.env.PANGOCAIRO_BACKEND = "fontconfig";
const { default: sharp } = await import("sharp");

const source = process.argv[2];
if (!source)
  throw new Error("Usage: node scripts/make-badge.mjs <font package>");
const file = (...parts) =>
  path.join(path.resolve(import.meta.dirname, ".."), ...parts);
const width = 336;
const height = 96;

const text = (content, size, color, weight) =>
  sharp({
    text: {
      text: `<span foreground="${color}">${content}</span>`,
      font: `Noto Serif SC ${weight} ${size}`,
      fontfile: path.join(
        source,
        weight === "Bold"
          ? "700Bold/NotoSerifSC_700Bold.ttf"
          : "500Medium/NotoSerifSC_500Medium.ttf",
      ),
      rgba: true,
      dpi: 72,
    },
  })
    .png()
    .toBuffer();

const card = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <linearGradient id="g" x2="0" y2="1">
      <stop stop-color="#e6edf5"/><stop offset="1" stop-color="#f7f9fa"/>
    </linearGradient>
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="url(#g)" stroke="#b9c7d4" stroke-width="2"/>
  </svg>`,
);
const mark = await sharp(file("public/brand/mountain.svg"), { density: 300 })
  .resize({ width: 60, height: 60, fit: "inside" })
  .toBuffer({ resolveWithObject: true });
const left = 100;
await sharp(card)
  .composite([
    {
      input: mark.data,
      left: 24,
      top: Math.round((height - mark.info.height) / 2),
    },
    { input: await text("已被收录于", 21, "#4f6172", "Medium"), left, top: 16 },
    { input: await text("仙人指路导航", 33, "#1d2b3a", "Bold"), left, top: 44 },
  ])
  .png({ palette: true, compressionLevel: 9 })
  .toFile(file("public/brand/badge.png"));
