"use client";
import { create } from "zustand";

// Recently opened sites. Kept only in this browser (localStorage), shown when
// the search box or the command palette is empty, and can be cleared there.
export type Visit = { url: string; name: string };
const key = "recent.v1";
const max = 12;

function isWebUrl(value: unknown) {
  try {
    return /^https?:$/.test(new URL(value as string).protocol);
  } catch {
    return false;
  }
}

export function parseVisits(value: string | null): Visit[] {
  try {
    const list: unknown = JSON.parse(value ?? "[]");
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (visit): visit is Visit =>
          isWebUrl(visit?.url) &&
          typeof visit.name === "string" &&
          !!visit.name,
      )
      .map(({ url, name }) => ({ url, name }))
      .slice(0, max);
  } catch {
    return [];
  }
}

export const pushVisit = (list: Visit[], visit: Visit) =>
  [visit, ...list.filter((item) => item.url !== visit.url)].slice(0, max);

export const useRecent = create<{ visits: Visit[] }>(() => ({ visits: [] }));

function store(visits: Visit[]) {
  useRecent.setState({ visits });
  try {
    if (visits.length) localStorage.setItem(key, JSON.stringify(visits));
    else localStorage.removeItem(key);
  } catch {}
}

export function loadRecent() {
  try {
    useRecent.setState({ visits: parseVisits(localStorage.getItem(key)) });
  } catch {}
}
export const recordVisit = (visit: Visit) =>
  store(pushVisit(useRecent.getState().visits, visit));
export const clearRecent = () => store([]);
