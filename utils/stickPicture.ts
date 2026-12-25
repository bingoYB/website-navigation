import { sticks } from "@/data/sticks";
import { assetPath } from "./assetPath";
import { clauses, stickTitle, wrapText } from "./sticks";

// QR code of https://nav.imbingo.top/ask?ref=qian: one base-36 number per row,
// error correction M, made with the npm package qrcode-generator. Make a new one
// when the address changes.
const code =
  "8ttvun 4j011d 6gpljx 6hf4nx 6gu999 4inf41 8tz2pr 10l4w 6d291n 1bbmy9 9fd6e " +
  "5z88vl 1vmoss 3wagrr 2ft9cn 2soks2 7z15m 42yjhq 5d7vsk 1zms10 35qhh8 tjq7 " +
  "8tyzx6 4jhe6x 6gft9w 6h0a7t 6havxh 4ilj2i 8txlea";
const address = "nav.imbingo.top/ask";

const width = 1080;
const height = 1440;
const margin = 84;
const hills = 660;
const ink = "#2c241b";
const paper = "#fffbf2";

type Style = {
  /** Colour of the stick's category on paper. */
  pigment: string;
  song: string;
  sans: string;
};

/** The colours and fonts in force on a slip of paper (StickPaper). */
export function paperStyle(slip: Element): Style {
  const style = getComputedStyle(slip);
  return {
    pigment: style.getPropertyValue("--pigment").trim(),
    song: style.getPropertyValue("--song").trim(),
    sans: style.fontFamily,
  };
}

const load = (path: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const picture = new Image();
    picture.onload = () => resolve(picture);
    picture.onerror = () => reject(new Error("Missing picture " + path));
    picture.src = assetPath(path);
  });

/** The brand painting along the bottom, dyed like the category pages. */
function landscape(art: HTMLImageElement, pigment: string) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = hills;
  const pen = canvas.getContext("2d");
  const span = (art.naturalWidth / art.naturalHeight) * canvas.height;
  const paint = () => pen.drawImage(art, width - span, 0, span, canvas.height);
  paint();
  pen.globalCompositeOperation = "color";
  pen.globalAlpha = 0.78;
  pen.fillStyle = pigment;
  pen.fillRect(0, 0, width, canvas.height);
  pen.globalAlpha = 1;
  // Only where there was paint, and fading into the paper above.
  pen.globalCompositeOperation = "destination-in";
  paint();
  const fade = pen.createLinearGradient(0, 0, 0, canvas.height);
  fade.addColorStop(0, "#0000");
  fade.addColorStop(0.6, "#000");
  pen.fillStyle = fade;
  pen.fillRect(0, 0, width, canvas.height);
  return canvas;
}

/** A stick as a picture to save and send on, 1080 × 1440. */
export async function drawPicture(number: number, style: Style) {
  const { verse, source, todo, says } = sticks[number - 1];
  const { pigment, song, sans } = style;
  const [art, mark, wordmark] = await Promise.all([
    load("/img/shanshui-small.webp"),
    load("/brand/mountain.svg"),
    load("/brand/wordmark.svg"),
    document.fonts.load("600 90px " + song, verse + source + todo),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  const write = (
    text: string,
    x: number,
    y: number,
    font: string,
    color = ink,
    align: CanvasTextAlign = "left",
  ) => {
    pen.font = font;
    pen.fillStyle = color;
    pen.textAlign = align;
    pen.textBaseline = "middle";
    pen.fillText(text, x, y);
  };
  const box = (
    color: string,
    ...[x, y, w, h, corners]: Parameters<typeof pen.roundRect>
  ) => {
    pen.fillStyle = color;
    pen.beginPath();
    // Safari before 16 only knows square corners.
    if (pen.roundRect) pen.roundRect(x, y, w, h, corners);
    else pen.rect(x, y, w, h);
    pen.fill();
  };
  /** Text from top to bottom around x. Book title marks turn with the line. */
  const column = (
    text: string,
    x: number,
    y: number,
    size: number,
    step: number,
    color = ink,
  ) => {
    [...text].forEach((char, i) => {
      pen.save();
      pen.translate(x, y + (i + 0.5) * step);
      if (/[《》]/.test(char)) pen.rotate(Math.PI / 2);
      write(char, 0, 0, `600 ${size}px ${song}`, color, "center");
      pen.restore();
    });
  };

  const sheet = pen.createLinearGradient(0, 0, 0, height);
  sheet.addColorStop(0, paper);
  sheet.addColorStop(1, "#f8efdc");
  pen.fillStyle = sheet;
  pen.fillRect(0, 0, width, height);
  pen.globalAlpha = 0.62;
  pen.drawImage(landscape(art, pigment), 0, height - hills);
  pen.globalAlpha = 0.46;
  pen.strokeStyle = pigment;
  pen.lineWidth = 2;
  pen.strokeRect(36, 36, width - 72, height - 72);
  pen.globalAlpha = 1;

  // Head: who made it, and which stick it is.
  pen.drawImage(mark, margin, 80, 68, 68);
  pen.drawImage(wordmark, margin + 84, 84, 154, 44);
  write(address, margin + 88, 144, `400 21px ${sans}`, "#6d6153");
  write(
    stickTitle(number),
    width - margin,
    114,
    `600 40px ${song}`,
    pigment,
    "right",
  );

  // The verse, from right to left.
  const lines = clauses(verse);
  const longest = Math.max(...lines.map((line) => line.length));
  const step = Math.min(112, 810 / longest);
  const size = step / 1.15;
  lines.forEach((line, i) =>
    column(line, width - margin - 62 - i * size * 1.66, 236, size, step),
  );

  // 宜, the source and the seal, down the left side.
  pen.fillStyle = pigment;
  pen.beginPath();
  pen.arc(margin + 32, 276, 32, 0, Math.PI * 2);
  pen.fill();
  write("宜", margin + 32, 277, `600 36px ${song}`, paper, "center");
  write(todo, margin + 82, 277, `600 40px ${song}`, pigment);
  const seal = { x: margin, y: 962, size: 88 };
  const room = 14;
  const columns = Math.ceil(source.length / room);
  for (let i = 0; i < columns; i++) {
    const part = source.slice(i * room, (i + 1) * room);
    const x = margin + 44 + (columns - 1 - i) * 48;
    // One column stands on the seal; several hang from the same height.
    const rows = columns > 1 ? room : part.length;
    column(part, x, seal.y - 26 - rows * 38, 32, 38);
  }
  box("#b9382a", seal.x, seal.y, seal.size, seal.size, [9, 7, 11, 6]);
  column("仙人", seal.x + 63, seal.y + 8, 34, 36, "#fff6ee");
  column("指路", seal.x + 25, seal.y + 8, 34, 36, "#fff6ee");

  // Foot: the remark, and a code to draw a stick of one's own.
  const panel = { x: 64, y: 1122, width: width - 128, height: 254 };
  box("#fffbf2e6", panel.x, panel.y, panel.width, panel.height, 24);
  const dot = 6;
  const rows = code.split(" ");
  const left = panel.x + panel.width - 34 - rows.length * dot;
  const top = panel.y + 28;
  pen.fillStyle = "#1d1812";
  rows.forEach((row, y) =>
    [...parseInt(row, 36).toString(2).padStart(rows.length, "0")].forEach(
      (bit, x) => {
        if (bit === "1") pen.fillRect(left + x * dot, top + y * dot, dot, dot);
      },
    ),
  );
  write(
    "扫码抽一支",
    left + (rows.length * dot) / 2,
    top + rows.length * dot + 25,
    `400 22px ${sans}`,
    "#6d6153",
    "center",
  );
  pen.font = `400 34px ${sans}`;
  const remark = wrapText(
    says,
    left - 44 - panel.x - 36,
    (text) => pen.measureText(text).width,
  );
  const start = panel.y + (panel.height - 46 - remark.length * 54) / 2;
  write("仙人说", panel.x + 36, start + 16, `600 27px ${song}`, pigment);
  remark.forEach((line, i) =>
    write(line, panel.x + 36, start + 46 + (i + 0.5) * 54, `400 34px ${sans}`),
  );
  return canvas;
}
