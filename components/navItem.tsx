"use client";
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  Search,
  Send,
  X,
} from "lucide-react";
import * as m from "motion/react-m";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Group, Site } from "@/data/schema";
import { createSearch } from "@/utils/search";
import SiteIcon from "./SiteIcon";
import { useLiveGroups } from "@/state/catalog";
import { groupAnchor, resolveLegacyAnchor } from "@/utils/groupAnchor";
import styles from "./navItem.module.css";
import "@/styles/content.css";
import AdSlot from "./AdSlot";
import AiPick from "./AiPick";
import IntentLink from "./IntentLink";
import { openPalette } from "./PaletteHost";
import { SearchField } from "./form";
import Pin from "./Pin";
import { openSubmit } from "./SubmitHost";
import { displayName, summary } from "@/utils/display";
import { lendIcon } from "@/utils/lendIcon";
import { numeral } from "@/utils/numeral";

export function Card({
  site,
  slug,
  article,
  home = false,
  compact = false,
  personal = false,
}: {
  site: Site;
  slug?: string;
  /** Slug of an /articles/[slug] introduction for this site. */
  article?: string;
  home?: boolean;
  /** Borderless one-line tile for the dense directory on the home page. */
  compact?: boolean;
  /** Private favorite that is not in the public catalog. */
  personal?: boolean;
}) {
  const name = displayName(site.name);
  const desc = summary(site.name, site.desc);
  return (
    <article
      className={compact ? "card tile" : "card"}
      onPointerEnter={lendIcon}
    >
      <a
        href={site.disabled ? undefined : site.url}
        aria-disabled={site.disabled}
        data-outbound={name}
        target="_blank"
        rel="nofollow noopener noreferrer"
        title={site.name + " · " + site.desc}
      >
        <SiteIcon {...site} personal={personal} />
        <div className="card-body">
          <strong>{name}</strong>
          <span>{site.disabled ? "暂时失效" : desc}</span>
        </div>
        {home && <ArrowUpRight className="out" size={16} />}
      </a>
      {!home && !site.disabled && <Pin site={site} />}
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

/** Verse at the head of a group: a door to its stick on /ask. */
function Epigraph({
  number,
  name,
  verse,
  source,
}: {
  number: number;
  name: string;
  verse: string;
  source: string;
}) {
  return (
    <IntentLink
      className="epigraph"
      href={"/ask#" + number}
      title={verse + source}
    >
      <span className="epigraph-verse">{verse.replace(/。$/, "")}</span>
      <span className="epigraph-name">{name}</span>
    </IntentLink>
  );
}

export default function NavItem({
  tab,
  description,
  data: snapshot,
  title,
  links,
  pages,
  articles = {},
  verses = {},
}: {
  tab: string;
  description: string;
  data: Group[];
  title: string;
  links: Record<string, string>;
  // Category pages in this build (old anchors may point at another one).
  pages: string[];
  articles?: Record<string, string>;
  /** The verse of a group, by its slug, and the number of its stick (/ask). */
  verses?: Record<
    string,
    { number: number; name: string; verse: string; source: string }
  >;
}) {
  const data = useLiveGroups(tab, snapshot);
  const [query, setQuery] = useState("");
  const search = useMemo(
    () => createSearch(data.flatMap((group) => group.item)),
    [data],
  );
  const results = search(query);
  const volume = numeral(pages.indexOf(tab) + 1);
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
  // Anchors: client navigations and the live catalog (which may replace the
  // snapshot's sections) need an explicit scroll, and old index anchors
  // (#tools-2) from before groups had slugs are sent to their new place.
  const router = useRouter();
  const settled = useRef("");
  useEffect(() => {
    // Instant, like the browser's own jump on load: Next.js re-renders after
    // history changes, which would cut a smooth scroll short.
    const scrollTo = (id: string) =>
      document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    const resolve = (event?: HashChangeEvent) => {
      let hash = "";
      try {
        hash = decodeURIComponent(window.location.hash.slice(1));
      } catch {}
      if (!hash) return;
      if (document.getElementById(hash)) {
        // The browser scrolls by itself for in-page links.
        if (!event && settled.current !== hash) scrollTo(hash);
        settled.current = hash;
        return;
      }
      const legacy = resolveLegacyAnchor(tab, hash, data, pages);
      if (!legacy) return;
      if (legacy.tab) {
        router.replace(
          "/nav/" + legacy.tab + (legacy.anchor ? "#" + legacy.anchor : ""),
        );
        return;
      }
      settled.current = legacy.anchor ?? "";
      window.history.replaceState(
        window.history.state,
        "",
        legacy.anchor
          ? "#" + legacy.anchor
          : window.location.pathname + window.location.search,
      );
      if (legacy.anchor) scrollTo(legacy.anchor);
      else window.scrollTo({ top: 0, behavior: "instant" });
    };
    resolve();
    window.addEventListener("hashchange", resolve);
    return () => window.removeEventListener("hashchange", resolve);
  }, [tab, data, router, pages]);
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
    <div className="wrap categories" data-cat={tab}>
      <header className="masthead">
        <div className="masthead-title">
          <h1>{title}导航</h1>
          {volume && (
            <b className="seal" aria-hidden="true">
              卷{volume}
            </b>
          )}
        </div>
        <p className="category-intro">{description}</p>
        <div className="masthead-tools">
          <SearchField
            label="筛选当前分类"
            placeholder={"搜索" + title + "网站"}
            value={query}
            onChange={setQuery}
            slash
          />
          <p className="facts">
            <span>
              <b>{data.reduce((sum, { item }) => sum + item.length, 0)}</b>{" "}
              个网站
            </span>
            <span>
              <b>{data.length}</b> 个分组
            </span>
          </p>
        </div>
      </header>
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
          {!results.length && (
            <div className="nothing">
              <p>这一卷里没有「{query.trim()}」，换个词，或者：</p>
              <button className="outline" onClick={openPalette}>
                <Search size={16} />
                在全站查找
              </button>
              <button className="outline" onClick={() => openSubmit()}>
                <Send size={16} />
                推荐收录
              </button>
            </div>
          )}
        </section>
      ) : (
        <>
          <m.nav layoutScroll className="subnav" aria-label="细分分类">
            {data.map((group, i) => (
              <a
                aria-current={active === i ? "location" : undefined}
                href={"#" + groupAnchor(tab, group, i)}
                key={group.title}
              >
                {active === i && (
                  <m.i className="thumb" layoutId="subnav" aria-hidden="true" />
                )}
                <span>{group.title}</span>
              </a>
            ))}
          </m.nav>
          <AdSlot id="category-top" />
          {data.map((group, i) => (
            <section
              className="category-section"
              id={groupAnchor(tab, group, i)}
              key={group.title}
            >
              <div className="group-head">
                <h2>
                  {group.title}
                  <small>{group.item.length}</small>
                </h2>
                <AiPick title={group.title} sites={group.item} />
                {verses[group.slug] && <Epigraph {...verses[group.slug]} />}
              </div>
              {group.description && (
                <p className={styles.intro}>{group.description}</p>
              )}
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
              {i === 1 && <AdSlot id="category-inline" />}
            </section>
          ))}
        </>
      )}
    </div>
  );
}
