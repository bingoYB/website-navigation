"use client";
import { useEffect, useState } from "react";
import { apiBase } from "@/utils/config";
import { consultPath, type ConsultStatus } from "@/utils/consult";

let status: Promise<boolean> | undefined;

/** Asked once per page load. Anything but a clear yes leaves the feature out. */
const readStatus = () =>
  (status ??= fetch(apiBase + consultPath)
    .then((response) => (response.ok ? response.json() : null))
    .then((body: ConsultStatus | null) => body?.enabled === true)
    .catch(() => false));

/** Whether 问仙人 can be asked, known once the search is in use. */
export function useConsult(active: boolean) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!active || enabled) return;
    let stale = false;
    readStatus().then((value) => {
      if (!stale) setEnabled(value);
    });
    return () => {
      stale = true;
    };
  }, [active, enabled]);
  return enabled;
}
