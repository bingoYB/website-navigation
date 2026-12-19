"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track, trackingAllowed } from "@/utils/events";

export default function Analytics() {
  const pathname = usePathname();
  useEffect(() => {
    if (!trackingAllowed()) return;
    if (!document.getElementById("baidu-analytics")) {
      window._hmt = window._hmt || [];
      const script = document.createElement("script");
      script.id = "baidu-analytics";
      script.src =
        "https://hm.baidu.com/hm.js?bdcdc5e1bdfb8f469e0f1b4566c19c0c";
      document.head.append(script);
    }
    function click(event: MouseEvent) {
      if (
        event.target instanceof Element &&
        event.target.closest("a[data-outbound]")
      ) {
        track("outbound_click");
      }
    }
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);
  useEffect(() => {
    track(
      "page_view",
      pathname.startsWith("/tools/")
        ? "detail"
        : pathname.startsWith("/nav/")
          ? "category"
          : /^\/topics(\/|$)/.test(pathname)
            ? "topic"
            : /^\/articles(\/|$)/.test(pathname)
              ? "article"
              : "home",
    );
  }, [pathname]);
  return null;
}
