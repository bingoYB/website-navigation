// Which sidebar entry a route belongs to. `pathname` comes from
// usePathname(), so it never carries the base path.
//   /              → "home"
//   /nav/<tab>     → the category id
//   /tools/<slug>  → "tools" (guides sit under the tools category)
//   /ask, /topics*, /articles* → the content section
//   /me            → "me" (我的收藏)
// Everything else (/about, /admin, 404) highlights nothing.
export function railCurrent(pathname: string): string | undefined {
  const [first = "", second] = pathname
    .replace(/\/+$/, "")
    .split("/")
    .slice(1);
  if (!first) return "home";
  if (first === "nav") return second ? decodeURIComponent(second) : undefined;
  if (first === "tools") return "tools";
  if (["ask", "topics", "articles", "me"].includes(first)) return first;
  return undefined;
}
