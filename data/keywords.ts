import keywords from "./keywords.json";
import { urlKey } from "../utils/submission";

// What people type when they need a site, besides its name and description:
// urlKey(site.url) -> words separated by spaces. Only the search uses them, so
// the pages load this file on first use: see state/keywords.ts.
const table: Record<string, string> = keywords;

export function keywordsOf(url: string) {
  return table[urlKey(url)] ?? "";
}
