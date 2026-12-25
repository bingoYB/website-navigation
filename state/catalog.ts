"use client";
import { useEffect, useMemo } from "react";
import { create } from "zustand";
import { catalogSchema, type Category, type Group, type Site } from "@/data/schema";
import { supabaseKey, supabaseUrl } from "@/utils/config";
import { groupAnchor } from "@/utils/groupAnchor";

// Pages render from the build-time snapshot, then swap in the live catalog so
// edits made in Supabase show up without waiting for the next deploy.
const cacheKey = "catalog.v1";
const maxAge = 10 * 60 * 1000;

export const useCatalogStore = create<{ tree: Category[] | null }>(() => ({
  tree: null,
}));

let started = false;

function readCache(): Category[] | null {
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
    if (!cached || Date.now() - cached.at > maxAge) return null;
    const parsed = catalogSchema.safeParse(cached.tree);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function loadCatalog() {
  if (started) return;
  started = true;
  const cached = readCache();
  if (cached) {
    useCatalogStore.setState({ tree: cached });
    return;
  }
  try {
    const response = await fetch(supabaseUrl + "/rest/v1/rpc/nav_tree", {
      method: "POST",
      headers: { apikey: supabaseKey, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return;
    const parsed = catalogSchema.safeParse(await response.json());
    if (!parsed.success || !parsed.data.length) return;
    useCatalogStore.setState({ tree: parsed.data });
    try {
      sessionStorage.setItem(
        cacheKey,
        JSON.stringify({ at: Date.now(), tree: parsed.data }),
      );
    } catch {}
  } catch {
    // Offline or the database is paused: keep the snapshot.
  }
}

// Drop the cached catalog after an admin edit so pages show the change.
export function refreshCatalog() {
  try {
    sessionStorage.removeItem(cacheKey);
  } catch {}
  started = false;
  return loadCatalog();
}

export function useLoadCatalog() {
  useEffect(() => {
    loadCatalog();
  }, []);
}

export function useLiveGroups(tab: string, fallback: Group[]): Group[] {
  const tree = useCatalogStore((s) => s.tree);
  return tree?.find((c) => c.id === tab)?.sub ?? fallback;
}

/** The given categories with their groups as they are now. */
export function useLiveCategories<T extends Pick<Category, "id" | "sub">>(
  fallback: T[],
): T[] {
  const tree = useCatalogStore((s) => s.tree);
  return useMemo(
    () =>
      tree
        ? fallback.map((item) => ({
            ...item,
            sub: tree.find(({ id }) => id === item.id)?.sub ?? item.sub,
          }))
        : fallback,
    [tree, fallback],
  );
}

export function useLiveSites(fallback: Site[]): Site[] {
  const tree = useCatalogStore((s) => s.tree);
  return useMemo(() => {
    const live = tree?.flatMap((c) => c.sub.flatMap((g) => g.item)) ?? [];
    return live.length ? live : fallback;
  }, [tree, fallback]);
}

export function useLiveMenu<
  T extends { id: string; sub: { title: string; anchor: string }[] },
>(fallback: T[]): T[] {
  const tree = useCatalogStore((s) => s.tree);
  return useMemo(() => {
    if (!tree) return fallback;
    // Only categories that have a pre-rendered page can be linked.
    return fallback.map((item) => {
      const live = tree.find((c) => c.id === item.id);
      return live
        ? {
            ...item,
            sub: live.sub.map((g, i) => ({
              title: g.title,
              anchor: groupAnchor(item.id, g, i),
            })),
          }
        : item;
    });
  }, [tree, fallback]);
}
