"use client";
import Link from "next/link";
import { ArrowUpRight, BookOpen, FileText, Star } from "lucide-react";
import type { Site } from "@/data/schema";
import SiteIcon from "@/components/SiteIcon";
import { useFavorites } from "@/components/Favorites";
import { displayName, summary } from "@/utils/display";
import "@/styles/content.css";

/** One site in a topic: catalog name and summary, the topic's note, a pin. */
export default function SiteEntry({
  id,
  site,
  note,
  article,
  guide,
}: {
  id: string;
  site: Site;
  note: string;
  article?: string;
  guide?: string;
}) {
  const { items, save } = useFavorites();
  const saved = items.some((item) => item.url === site.url);
  const name = displayName(site.name);
  return (
    <li className="topic-site" id={id}>
      <SiteIcon {...site} />
      <div>
        <h3>
          <a
            href={site.url}
            data-outbound=""
            target="_blank"
            rel="nofollow noopener noreferrer"
          >
            {name}
            <ArrowUpRight size={15} />
          </a>
        </h3>
        <p className="topic-site-desc">{summary(site.name, site.desc)}</p>
        <p className="topic-site-note">{note}</p>
        {(article || guide) && (
          <p className="topic-site-links">
            {article && (
              <Link href={"/articles/" + article} prefetch={false}>
                <FileText size={13} />
                网站介绍
              </Link>
            )}
            {guide && (
              <Link href={"/tools/" + guide} prefetch={false}>
                <BookOpen size={13} />
                使用指南
              </Link>
            )}
          </p>
        )}
      </div>
      <button
        aria-pressed={saved}
        aria-label={(saved ? "移出常用 · " : "加入常用 · ") + name}
        title={saved ? "移出常用" : "加入常用"}
        className="pin"
        onClick={() =>
          save(
            saved ? items.filter((s) => s.url !== site.url) : [...items, site],
          )
        }
      >
        <Star size={16} fill={saved ? "currentColor" : "none"} />
      </button>
    </li>
  );
}
