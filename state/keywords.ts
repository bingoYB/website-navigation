"use client";
import { useEffect, useState } from "react";

type KeywordsOf = (url: string) => string;
let loaded: KeywordsOf | undefined;

/** The search words of data/keywords.ts, loaded once the search is in use. */
export function useKeywords(active: boolean): KeywordsOf | undefined {
  const [keywordsOf, setKeywordsOf] = useState<KeywordsOf | undefined>(
    () => loaded,
  );
  useEffect(() => {
    if (!active || keywordsOf) return;
    let stale = false;
    import("@/data/keywords").then(
      (module) => {
        loaded = module.keywordsOf;
        if (!stale) setKeywordsOf(() => module.keywordsOf);
      },
      // Offline: names and descriptions still match.
      () => {},
    );
    return () => {
      stale = true;
    };
  }, [active, keywordsOf]);
  return keywordsOf;
}
