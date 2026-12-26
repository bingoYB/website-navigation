import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

type Connection = { saveData?: boolean; effectiveType?: string };

/** Time the page gets for itself after loading, in milliseconds. */
const settle = 1000;
/** One after the other: what the first request learns about a route saves the
    pages of the same route two requests each. */
const pace = 300;

/**
 * Fetches the pages of the rail in the background, so that a click shows them
 * at once however far away the server is. Next.js asks for them at low
 * priority. On small screens the rail is a drawer: nothing is fetched before
 * it opens. Visitors who save data get each page when they ask for it.
 */
export default function useWarmPages(
  hrefs: string[],
  {
    drawer,
    paused,
  }: {
    /** The drawer is open. */
    drawer: boolean;
    /** The visitor waits for a page: it gets the connection to itself. */
    paused: boolean;
  },
) {
  const router = useRouter();
  const queue = useRef<string[]>(null);
  useEffect(() => {
    if (paused) return;
    const { saveData, effectiveType = "" } =
      (navigator as { connection?: Connection }).connection ?? {};
    if (saveData || effectiveType.endsWith("2g")) return;
    if (!drawer && matchMedia("(max-width: 900px)").matches) return;
    const left = (queue.current ??= [...hrefs]);
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      const href = left.shift();
      if (!href) return;
      router.prefetch(href);
      timer = setTimeout(next, pace);
    };
    const start = () => {
      timer = setTimeout(next, drawer ? 0 : settle);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", start);
    };
  }, [hrefs, drawer, paused, router]);
}
