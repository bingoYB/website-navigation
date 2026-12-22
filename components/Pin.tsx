"use client";
import { Star } from "lucide-react";
import type { Site } from "@/data/schema";
import { displayName } from "@/utils/display";
import { useFavorites } from "./Favorites";

/** Star that keeps a site in the favorites. */
export default function Pin({
  site,
  labelled = false,
}: {
  site: Site;
  /** Button with visible text, for pages about a single site. */
  labelled?: boolean;
}) {
  const { items, save } = useFavorites();
  const saved = items.some((item) => item.url === site.url);
  const action = saved ? "移出常用" : "加入常用";
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={action + " · " + displayName(site.name)}
      title={action}
      className={labelled ? "pin-button" : "pin"}
      onClick={() =>
        save(saved ? items.filter((s) => s.url !== site.url) : [...items, site])
      }
    >
      <Star size={16} fill={saved ? "currentColor" : "none"} />
      {labelled && <span>{saved ? "已在常用" : "加入常用"}</span>}
    </button>
  );
}
