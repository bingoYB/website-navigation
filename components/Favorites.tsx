"use client";
import { createContext, useContext, useMemo } from "react";
import { useLocalStorageState } from "@/utils/hooks/useLocalStorage";
import type { Site } from "@/data/schema";
import home from "@/data/often.json";
import { siteSchema } from "@/data/schema";
const defaults: Site[] = home.flatMap((group) => group.item);
const parse = (value: string) => siteSchema.array().parse(JSON.parse(value));
const Context = createContext<{ items: Site[]; save: (next: Site[]) => void }>(
  null,
);
export const useFavorites = () => useContext(Context);
export function Favorites({ children }: { children: React.ReactNode }) {
  const [items, save] = useLocalStorageState<Site[]>("favorites.v1", {
    defaultValue: defaults,
    deserializer: parse,
  });
  const value = useMemo(() => ({ items, save }), [items, save]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
