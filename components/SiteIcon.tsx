import {
  CloudSun,
  Flame,
  Orbit,
  Layers,
  FileText,
  Image as Photo,
  Languages,
  CodeXml,
  Database,
  Scissors,
  ScanText,
  FileOutput,
  Cloud,
  Paintbrush,
  Lock,
} from "lucide-react";
import type { ReactNode } from "react";
import icons from "@/data/icons.json";
import type { Site } from "@/data/schema";
import { assetPath } from "@/utils/assetPath";

/** Hosts with a self-hosted icon in public/icons (scripts/fetch-icons.mjs). */
const iconHosts = new Set<string>(icons);
const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");
/** Path of the site's own icon file, if there is one. */
export function iconPath(url: string) {
  const host = hostOf(url);
  return iconHosts.has(host)
    ? assetPath("/icons/" + host + ".webp")
    : undefined;
}
/** A recommended site is an icon and one sentence, so both should say something. */
export const presentable = ({ url, desc }: Site) =>
  Boolean(iconPath(url)) && desc.trim().length >= 12;
export function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5A11.7 11.7 0 0 0 8.3 23.3c.6.1.8-.3.8-.6v-2.3c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.4-1.3-5.4-5.8 0-1.3.5-2.3 1.2-3.2-.1-.3-.5-1.5.2-3.1 0 0 1-.4 3.3 1.2a12 12 0 0 1 6 0c2.3-1.6 3.3-1.2 3.3-1.2.7 1.6.3 2.8.2 3.1.7.9 1.2 1.9 1.2 3.2 0 4.5-2.8 5.5-5.4 5.8.4.4.8 1.1.8 2.2v3.4c0 .3.2.7.8.6A11.7 11.7 0 0 0 12 .5Z" />
    </svg>
  );
}
function Weibo() {
  return (
    <svg viewBox="0 0 40 40">
      <path
        fill="#e83a32"
        d="M3 23C5 16 14 8 19 9Q22 10 20 15Q32 10 29 18C44 22 30 35 16 34Q1 34 3 23"
      />
      <ellipse
        cx="17"
        cy="25"
        rx="11"
        ry="7.6"
        fill="white"
        transform="rotate(-12 17 25)"
      />
      <circle cx="16" cy="25" r="5.6" />
      <circle cx="14" cy="26" r="2.3" fill="white" />
      <path
        d="M25 5Q38 4 36 16M26 10Q32 9 31 15"
        fill="none"
        stroke="#f90"
        strokeLinecap="round"
        strokeWidth="3"
      />
    </svg>
  );
}
function Juejin() {
  return (
    <svg viewBox="0 0 36 36" fill="#1979ff">
      <path d="M18 3l6 5-6 5-6-5zM5 13l4-3 9 7 9-7 4 3-13 10zM0 21l4-3 14 10 14-10 4 3-18 13z" />
    </svg>
  );
}
const marks: Record<string, [string, typeof Flame | string | typeof Weibo]> = {
  "tophub.today": ["#ff643b", Flame],
  "weibo.com": ["#fff1e8", Weibo],
  "github.com": ["#242931", GithubMark],
  "zhihu.com": ["#1677ff", "知"],
  "36kr.com": ["#168bf3", "36Kr"],
  "juejin.im": ["#eaf4ff", Juejin],
  "dmxq.fun": ["#8161ed", Orbit],
  "qweather.com": ["#39aee9", CloudSun],
  "doc2x.noedgeai.com": ["#5275ee", FileText],
  "smallpdf.com": ["#e65a52", FileOutput],
  "cloudconvert.com": ["#da6a57", Cloud],
  "web.baimiaoapp.com": ["#508fd8", ScanText],
  "photopea.com": ["#1c988e", Paintbrush],
  "remove.bg": ["#596579", Scissors],
  "tinyjpg.com": ["#e68c44", Photo],
  "carbon.now.sh": ["#394258", CodeXml],
  "supabase.com": ["#2da875", Database],
  "tool.lu": ["#5a77a7", Layers],
  "deepl.com": ["#183b5c", Languages],
};
const colors = [
  "#337b73",
  "#6d6ba7",
  "#4d80ad",
  "#c06d50",
  "#667f51",
  "#a05c77",
];
export default function SiteIcon({
  url,
  name,
  personal = false,
}: {
  url: string;
  name: string;
  /** Private entry that is not in the public catalog: adds a lock badge. */
  personal?: boolean;
}) {
  const host = hostOf(url);
  const file = iconPath(url);
  let mark: ReactNode;
  if (file) {
    // The file already holds the layout (padding, background) at 96×96.
    mark = (
      <span className="mark image" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, self-hosted file */}
        <img
          src={file}
          alt=""
          width={96}
          height={96}
          loading="lazy"
          decoding="async"
        />
      </span>
    );
  } else {
    const [color, Mark] = marks[host] || [
      colors[host.charCodeAt(0) % colors.length],
      Array.from(name)[0].toUpperCase(),
    ];
    mark = (
      <span
        className={"mark" + (host === "36kr.com" ? " kr" : "")}
        style={{ background: color }}
        aria-hidden="true"
      >
        {typeof Mark === "string" ? Mark : <Mark />}
      </span>
    );
  }
  if (!personal) return mark;
  return (
    <span className="personal-mark">
      {mark}
      <span className="personal-badge" title="仅自己可见">
        <Lock aria-hidden="true" />
        <span className="sr-only">仅自己可见</span>
      </span>
    </span>
  );
}
