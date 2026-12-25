import type { PlacementId } from "../data/placements";
import { count } from "./stats";

declare global {
  interface Window {
    _hmt?: string[][];
  }
}

export function trackingAllowed() {
  return (
    typeof window !== "undefined" &&
    navigator.doNotTrack !== "1" &&
    !(navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl
  );
}

export type PageLabel =
  | "home"
  | "category"
  | "detail"
  | "topic"
  | "article"
  | "personal"
  | "about"
  | "start"
  | "promote"
  | "ask"
  | "ai";

export type Action =
  | "favorite_add"
  | "signup"
  | "submit_open"
  | "submit_done"
  | "install"
  | "start_open"
  | "promote_mail"
  | "ask_draw"
  | "ask_picture"
  | "consult"
  | "consult_none"
  | "consult_open"
  | "ai_prompt"
  | "mcp_copy";

/** Fixed page_view label for a route (pathname without the base path). */
export function pageLabel(pathname: string): PageLabel {
  if (pathname.startsWith("/tools/")) return "detail";
  if (pathname.startsWith("/nav/")) return "category";
  if (/^\/topics(\/|$)/.test(pathname)) return "topic";
  if (/^\/articles(\/|$)/.test(pathname)) return "article";
  if (/^\/me\/?$/.test(pathname)) return "personal";
  if (/^\/about\/?$/.test(pathname)) return "about";
  if (/^\/start\/?$/.test(pathname)) return "start";
  if (/^\/promote\/?$/.test(pathname)) return "promote";
  if (/^\/ask\/?$/.test(pathname)) return "ask";
  if (/^\/ai\/?$/.test(pathname)) return "ai";
  return "home";
}

// Ad events are labeled only with the placement id: no creative, URL or user.
export function track(event: "ad_view" | "ad_click", label: PlacementId): void;
export function track(
  event: "page_view" | "search" | "search_no_result" | "outbound_click",
  // "ai": the text was handed to an AI assistant, see utils/engines.ts.
  label?: PageLabel | "local" | "engine" | "ai",
): void;
// First-party counters only, not sent to Baidu. A favorite_change has no total
// of its own: it marks the visitor as active.
export function track(event: "action", label: Action): void;
export function track(event: "favorite_change"): void;
export function track(event: string, label = "local") {
  if (!trackingAllowed()) return;
  if (event !== "action" && event !== "favorite_change") {
    const category = event.startsWith("ad_") ? "ad" : "navigation";
    window._hmt?.push(["_trackEvent", category, event, label]);
  }
  count(event, label);
}
