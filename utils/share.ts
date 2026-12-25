import drawn from "@/data/share.json";

/**
 * Picture of 问路签, a topic or an article for link previews, drawn by
 * scripts/make-share.mjs. Without one for the current title the page uses the
 * brand picture (utils/seo.ts).
 */
export function shareImage(
  page: "ask" | `${"topics" | "articles"}/${string}`,
  title: string,
) {
  return (drawn as Record<string, string>)[page] === title
    ? "/brand/share/" + page.replace("/", "-") + ".jpg"
    : undefined;
}
