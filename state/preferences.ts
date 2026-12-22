"use client";
import { useSyncExternalStore } from "react";

// Display preferences live on <html data-*> so CSS applies them before
// hydration (see bootScript in utils/sky.ts). Components read them from there.
type Preference = "compact" | "motion" | "sky" | "skyMode";
const event = "preference-change";

export function setPreference(key: "compact" | "motion", value: string) {
  document.documentElement.dataset[key] = value;
  try {
    localStorage.setItem(key, value);
  } catch {}
  window.dispatchEvent(new Event(event));
}

function subscribe(notify: () => void) {
  window.addEventListener(event, notify);
  window.addEventListener("sky-change", notify);
  return () => {
    window.removeEventListener(event, notify);
    window.removeEventListener("sky-change", notify);
  };
}

/** Undefined while server rendering and during hydration. */
export const usePreference = (key: Preference): string | undefined =>
  useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset[key],
    () => undefined,
  );
