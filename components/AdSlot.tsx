"use client";
import dynamic from "next/dynamic";
import { creatives } from "@/data/ads";
import type { PlacementId } from "@/data/placements";

// The renderer and its styles load only for slots that have creatives, so a
// build without ads ships no ad markup or stylesheet in its pages.
const AdPlacement = dynamic(() => import("./AdPlacement"));
const filled = new Set(creatives.map((creative) => creative.slot));

/** Ad or paid-promotion placement, registered in data/placements.ts. */
export default function AdSlot({
  id,
  fallback = null,
}: {
  id: PlacementId;
  /** Shown in place of the ad whenever there is none to show. */
  fallback?: React.ReactNode;
}) {
  return filled.has(id) ? <AdPlacement id={id} fallback={fallback} /> : fallback;
}
