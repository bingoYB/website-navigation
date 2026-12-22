"use client";
import Link from "next/link";
import { ArrowUpRight, BookOpen, FileText } from "lucide-react";
import type { Site } from "@/data/schema";
import SiteIcon from "@/components/SiteIcon";
import Pin from "@/components/Pin";
import { displayName, summary } from "@/utils/display";
import { lendIcon } from "@/utils/lendIcon";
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
  const name = displayName(site.name);
  return (
    <li className="topic-site" id={id} onPointerEnter={lendIcon}>
      <SiteIcon {...site} />
      <div>
        <h3>
          <a
            href={site.url}
            data-outbound={name}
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
      <Pin site={site} />
    </li>
  );
}
