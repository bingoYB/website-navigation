"use client";
import { RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import type { Site } from "@/data/schema";
import { useLiveSites } from "@/state/catalog";
import { dailySites, dayKey } from "@/utils/dailySites";
import { displayName, summary } from "@/utils/display";
import { useFavorites } from "./Favorites";
import { useNow } from "./Luminary";
import SiteIcon, { iconPath } from "./SiteIcon";

/** The tile is an icon and one sentence, so both should say something. */
const ready = ({ url, desc }: Site) =>
  Boolean(iconPath(url)) && desc.trim().length >= 12;

/**
 * 今日指路: one catalog site a day that is not among the favorites next to it.
 * Fills the home-hero ad slot whenever there is no ad to show.
 */
export default function DailySite({ sites: snapshot }: { sites: Site[] }) {
  const sites = useLiveSites(snapshot);
  const { items } = useFavorites();
  const now = useNow();
  const day = now && dayKey(now);
  const [skipped, setSkipped] = useState(0);
  const deck = useMemo(
    () => (day ? dailySites(sites, day, ready) : []),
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
  return (
    <section className="hero-tile daily" aria-labelledby="daily-heading">
      <h2 id="daily-heading">今日指路</h2>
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
      <button
        type="button"
        className="daily-next"
        disabled={fresh.length < 2}
        onClick={() => setSkipped(skipped + 1)}
      >
        <RefreshCw size={13} />
        <span>换一个</span>
      </button>
      <span className="sr-only" role="status">
        {skipped > 0 && name}
      </span>
    </section>
  );
}
