import CopyField from "./CopyField";
import { origin } from "@/utils/seo";

// Visitors who follow a badge are counted as the source `ref:listed`.
const link = origin + "/?ref=listed";
const image = origin + "/brand/badge.png";
const alt = "已被仙人指路收录";
const snippets = [
  {
    id: "html",
    use: "HTML，放在网站页脚或关于页。",
    value: `<a href="${link}" target="_blank" rel="noopener"><img src="${image}" alt="${alt}" width="168" height="48"></a>`,
  },
  {
    id: "markdown",
    use: "Markdown，放在 GitHub 的 README 里。",
    value: `[![${alt}](${image})](${link})`,
  },
];

/** The badge for listed sites, with the code to put it on a page. */
export default function ListedBadge() {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="listed-badge"
        src="/brand/badge.png"
        alt={`徽章：${alt}`}
        width={168}
        height={48}
        loading="lazy"
      />
      {snippets.map(({ id, use, value }) => (
        <div className="copy-box badge-code" key={id}>
          <CopyField value={value} noun="代码" />
          <p>{use}</p>
        </div>
      ))}
    </>
  );
}
