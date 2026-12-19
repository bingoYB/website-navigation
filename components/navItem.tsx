"use client";
import {
  Star,
  ArrowUpRight,
  BookOpen,
  FileText,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Group, Site } from "@/data/schema";
import { createSearch } from "@/utils/search";
import SiteIcon from "./SiteIcon";
import { useFavorites } from "./Favorites";
import { useLiveGroups } from "@/state/catalog";
import "@/styles/content.css";

import { displayName, summary } from "@/utils/display";
export function Card({
  site,
  slug,
  article,
  home = false,
}: {
  site: Site;
  slug?: string;
  /** Slug of an /articles/[slug] introduction for this site. */
  article?: string;
  home?: boolean;
}) {
  const { items, save } = useFavorites();
  const saved = items.some((item) => item.url === site.url);
  const name = displayName(site.name);
  const desc = summary(site.name, site.desc);
  return (
    <article className="card">
      <a
        href={site.disabled ? undefined : site.url}
        aria-disabled={site.disabled}
        data-outbound=""
        target="_blank"
        rel="nofollow noopener noreferrer"
        title={site.name + " · " + site.desc}
      >
        <SiteIcon {...site} />
        <div className="card-body">
          <strong>{name}</strong>
          <span>{site.disabled ? "暂时失效" : desc}</span>
        </div>
        {home && <ArrowUpRight className="out" size={16} />}
      </a>
      {!home && !site.disabled && (
        <button
          aria-pressed={saved}
          aria-label={(saved ? "移出常用 · " : "加入常用 · ") + name}
          title={saved ? "移出常用" : "加入常用"}
          className="pin"
          onClick={() =>
            save(
              saved
                ? items.filter((s) => s.url !== site.url)
                : [...items, site],
            )
          }
        >
          <Star size={16} fill={saved ? "currentColor" : "none"} />
        </button>
      )}
      {slug && (
        <Link
          className="guide-link"
          href={"/tools/" + slug}
          aria-label={name + " 使用指南"}
          prefetch={false}
        >
          <BookOpen size={13} />
          指南
        </Link>
      )}
      {article && (
        <Link
          className="guide-link article-link"
          href={"/articles/" + article}
          aria-label={name + " 网站介绍"}
          prefetch={false}
        >
          <FileText size={13} />
          介绍
        </Link>
      )}
    </article>
  );
}

export default function NavItem({
  tab,
  description,
  data: snapshot,
  title,
  links,
  articles = {},
}: {
  tab: string;
  description: string;
  data: Group[];
  title: string;
  links: Record<string, string>;
  articles?: Record<string, string>;
}) {
  const data = useLiveGroups(tab, snapshot);
  const [query, setQuery] = useState("");
  const search = useMemo(
    () => createSearch(data.flatMap((group) => group.item)),
    [data],
  );
  const results = search(query);
  // Filtering replaces the anchored sections. Restore them before jumping.
  useEffect(() => {
    const jump = (event: CustomEvent<string>) => {
      if (!query.trim()) return;
      setQuery("");
      requestAnimationFrame(() =>
        document.getElementById(event.detail)?.scrollIntoView(),
      );
    };
    window.addEventListener("jump-group", jump);
    return () => window.removeEventListener("jump-group", jump);
  }, [query]);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const link = document.querySelector<HTMLElement>(".subnav a[aria-current]");
    const nav = link?.parentElement;
    if (link && nav && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft =
        link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
    }
  }, [active]);
  useEffect(() => {
    if (query.trim()) return;
    const groups = Array.from(
      document.querySelectorAll<HTMLElement>(".category-section"),
    );
    const update = () => {
      const bottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      let index = 0;
      groups.forEach((group, i) => {
        if (group.getBoundingClientRect().top <= 168) index = i;
      });
      setActive(bottom ? groups.length - 1 : index);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [query]);
  return (
    <div className="wrap categories">
      <div className="category-banner">
        <h1>{title}导航</h1>
        <label className="filter">
          <Search size={17} />
          <input
            aria-label="筛选当前分类"
            placeholder={"搜索" + title + "网站"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button aria-label="清空筛选" onClick={() => setQuery("")}>
              <X size={16} />
            </button>
          )}
        </label>
      </div>
      {query.trim() ? (
        <section className="category-section">
          <h2 role="status">
            {results.length ? "搜索结果" : "没有匹配的网站"}
            <small>{results.length}</small>
          </h2>
          <div className="grid">
            {results.map((site) => (
              <Card
                site={site}
                slug={links[site.url]}
                article={articles[site.url]}
                key={site.url}
              />
            ))}
          </div>
        </section>
      ) : (
        <>
          <p className="category-intro">{description}</p>
          <nav className="subnav" aria-label="细分分类">
            {data.map((group, i) => (
              <a
                aria-current={active === i ? "location" : undefined}
                href={"#" + tab + "-" + i}
                key={group.title}
              >
                {group.title}
              </a>
            ))}
          </nav>
          {data.map((group, i) => (
            <section
              className="category-section"
              id={tab + "-" + i}
              key={group.title}
            >
              <h2>
                {group.title}
                <small>{group.item.length}</small>
              </h2>
              <div className="grid">
                {group.item.map((site, j) => (
                  <Card
                    site={site}
                    slug={links[site.url]}
                    article={articles[site.url]}
                    key={j}
                  />
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
