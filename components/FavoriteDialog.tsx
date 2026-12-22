"use client";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { useCatalogStore } from "@/state/catalog";
import {
  topCategories,
  type CatalogIndex,
  type Favorite,
} from "@/utils/favorites";
import { openSubmit } from "./SubmitHost";

const FavoriteForm = dynamic(() => import("./FavoriteForm"), { ssr: false });

export type CategoryOption = { id: string; title: string };

/** Top-level categories from the live catalog, falling back to the build-time list. */
export function useCategoryOptions(
  fallback: CategoryOption[],
): CategoryOption[] {
  const tree = useCatalogStore((s) => s.tree);
  return useMemo(
    () =>
      tree
        ? topCategories(tree).map(({ id, title }) => ({ id, title }))
        : fallback,
    [tree, fallback],
  );
}

/** Opens the public "推荐网站" form prefilled with a custom favorite. */
export function recommend(item: Favorite, categories: CategoryOption[]) {
  openSubmit({
    url: item.url,
    name: item.name,
    desc: item.desc,
    category: categories.find((c) => c.id === item.category)?.title,
  });
}

/** `target`: null when closed, `{}` to add, `{ item }` to edit. */
export type FavoriteTarget = { item?: Favorite } | null;

/** Adds or edits a favorite. The form loads when it is first opened. */
export default function FavoriteDialog(props: {
  target: FavoriteTarget;
  close: () => void;
  index: CatalogIndex;
  categories: CategoryOption[];
}) {
  const [used, setUsed] = useState(false);
  if (props.target && !used) setUsed(true);
  return used ? <FavoriteForm {...props} /> : null;
}
