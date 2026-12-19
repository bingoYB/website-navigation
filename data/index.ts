import catalog from "./catalog.json";
import { catalogSchema } from "./schema";
import { createSearch } from "../utils/search";
import { groupAnchor } from "../utils/groupAnchor";

// Build-time snapshot of the Supabase catalog (npm run catalog:pull).
// Pages refresh it in the browser, see state/catalog.ts.
const tree = catalogSchema.parse(catalog);

// The hidden "often" category seeds the home page favorites.
export const often = tree.find((tab) => tab.id === "often")?.sub ?? [];

export const navData = [
  { title: "首页", icon: "icon-shouye", id: "home", description: "", sub: [] },
  ...tree
    .filter((tab) => tab.listed !== false)
    .map(({ id, title, icon, description = "", sub }) => ({
      id,
      title,
      icon,
      description,
      sub,
    })),
];
export const categories = navData.filter((tab) => tab.id !== "home");
export const menu = navData.map(({ id, title, icon, sub }) => ({
  id,
  title,
  icon,
  sub: sub.map((group, index) => ({
    title: group.title,
    anchor: groupAnchor(id, group, index),
  })),
}));
export const sites = categories.flatMap((tab) =>
  tab.sub.flatMap((group) => group.item),
);
const webData = { navData, search: createSearch(sites) };
export default webData;
