"use client";

import { useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { useCatalogStore } from "@/state/catalog";
import { mayRecord, record } from "@/utils/clarity";
import { clarityId } from "@/utils/config";
import { trackingAllowed } from "@/utils/events";
import { catalogIndex } from "@/utils/favorites";
import { useRecent } from "@/utils/recent";
import { countingAllowed } from "@/utils/stats";
import { useFavorites } from "./Favorites";

/** Microsoft Clarity: heatmaps and masked recordings, see handbook/privacy.md. */
export default function Clarity() {
  const pathname = usePathname();
  const { items, cloud } = useFavorites();
  const visits = useRecent((state) => state.visits);
  const tree = useCatalogStore((state) => state.tree);
  // Without the catalog private addresses cannot be told apart: do not record.
  const index = useMemo(
    () =>
      tree && catalogIndex(tree.flatMap((c) => c.sub.flatMap((g) => g.item))),
    [tree],
  );
  useEffect(() => {
    if (!clarityId) return;
    record(
      clarityId,
      trackingAllowed() &&
        countingAllowed() &&
        !cloud &&
        !!index &&
        mayRecord(pathname, [...items, ...visits], index),
    );
  }, [pathname, items, visits, cloud, index]);
  return null;
}
