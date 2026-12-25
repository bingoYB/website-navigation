"use client";
import { RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import type { Category } from "@/data/schema";
import { useLiveCategories } from "@/state/catalog";
import { dailySites, dayKey } from "@/utils/dailySites";
import { displayName, summary } from "@/utils/display";
import { useFavorites } from "./Favorites";
import IntentLink from "./IntentLink";
import { useNow } from "./Luminary";
import SiteIcon, { presentable } from "./SiteIcon";

/**
 * 今日指路: one catalog site a day that is not among the favorites next to it,
 * under the verse of its group. Fills the home-hero ad slot whenever there is
 * no ad to show.
 */
export default function DailySite({
  categories: snapshot,
  verses,
}: {
  categories: Pick<Category, "id" | "sub">[];
  /** By "<category id>/<group slug>", see data/sticks.ts. */
  verses: Record<string, string>;
}) {
  const categories = useLiveCategories(snapshot);
  const { sites, verseOf } = useMemo(() => {
    const groups = categories.flatMap(({ id, sub }) =>
      sub.map(({ slug, item }) => ({ verse: verses[id + "/" + slug], item })),
    );
    return {
      sites: groups.flatMap(({ item }) => item),
      verseOf: (url: string) =>
        groups.find(({ item }) => item.some((site) => site.url === url))?.verse,
    };
  }, [categories, verses]);
  const { items } = useFavorites();
  const now = useNow();
  const day = now && dayKey(now);
  const [skipped, setSkipped] = useState(0);
  const deck = useMemo(
    () => (day ? dailySites(sites, day, presentable) : []),
    [sites, day],
  );
  const fresh = useMemo(() => {
    const saved = new Set(items.map((item) => item.url));
    const rest = deck.filter((site) => !saved.has(site.url));
    return rest.length ? rest : deck;
  }, [deck, items]);
  // Empty in the exported HTML: the day is only known in the browser.
  const site = fresh[skipped % fresh.length];
  const name = site && displayName(site.name);
  const verse = site && verseOf(site.url);
  return (
    <section className="hero-tile daily" aria-labelledby="daily-heading">
      <h2 id="daily-heading">今日指路</h2>
      {verse && <p className="daily-verse">{verse}</p>}
      {site && (
        <a
          key={site.url}
          className="daily-site"
          href={site.url}
          data-outbound={name}
          target="_blank"
          rel="nofollow noopener noreferrer"
          title={site.name + " · " + site.desc}
        >
          <SiteIcon url={site.url} name={site.name} />
          <span className="daily-body">
            <strong>{name}</strong>
            <span>{summary(site.name, site.desc)}</span>
          </span>
        </a>
      )}
      <div className="daily-tools">
        <IntentLink href="/ask">抽签</IntentLink>
        <button
          type="button"
          aria-label="换一个"
          disabled={fresh.length < 2}
          onClick={() => setSkipped(skipped + 1)}
        >
          <RefreshCw size={13} />
          <span>换一个</span>
        </button>
      </div>
      <span className="sr-only" role="status">
        {skipped > 0 && name}
      </span>
    </section>
  );
}
