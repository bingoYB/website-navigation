"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { pageLabel, track, trackingAllowed } from "@/utils/events";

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
    const installed = () => track("action", "install");
    document.addEventListener("click", click);
    window.addEventListener("appinstalled", installed);
    return () => {
      document.removeEventListener("click", click);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  useEffect(() => {
    track("page_view", pageLabel(pathname));
  }, [pathname]);
  return null;
}
