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

export function track(
  event: "page_view" | "search" | "search_no_result" | "outbound_click",
  label:
    | "home"
    | "category"
    | "detail"
    | "topic"
    | "article"
    | "local"
    | "engine" = "local",
) {
  if (trackingAllowed())
    window._hmt?.push(["_trackEvent", "navigation", event, label]);
}
