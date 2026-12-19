import { legacyAnchors } from "../data/taxonomy";

type Anchored = { slug?: string };

/**
 * In-page anchor of a group on /nav/<tab>. Groups have a stable slug once the
 * taxonomy migration has run; older catalogs fall back to the list position.
 */
export function groupAnchor(tab: string, group: Anchored, index: number) {
  return group.slug || tab + "-" + index;
}

/**
 * Where an old index anchor ("#<tab>-<n>") points in the current catalog:
 * another category page, a group on this page, or this page's top
 * (an empty object). Returns null for anything that is not an old anchor.
 * `pages` lists the category pages that exist in this build; a group that
 * moved to a page not built yet resolves to this page's top.
 */
export function resolveLegacyAnchor(
  tab: string,
  hash: string,
  groups: readonly Anchored[],
  pages?: readonly string[],
): { tab?: string; anchor?: string } | null {
  const match = /^([a-z][a-z0-9-]*)-(\d+)$/.exec(hash);
  if (!match || match[1] !== tab) return null;
  // Slugged groups mean the taxonomy moved the old groups around.
  if (groups.some((group) => group.slug)) {
    const moved = legacyAnchors[hash];
    if (moved && moved.tab !== tab)
      return !pages || pages.includes(moved.tab) ? moved : {};
    if (moved)
      return groups.some((group) => group.slug === moved.anchor)
        ? { anchor: moved.anchor }
        : {};
  }
  const index = Number(match[2]);
  return index < groups.length
    ? { anchor: groupAnchor(tab, groups[index], index) }
    : null;
}
