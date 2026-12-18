import { jsonp } from "@/utils/jsonp";

export async function getSearchSuggestions(query: string): Promise<string[]> {
  const data = await jsonp("https://api.bing.com/qsonhs.aspx", {
    type: "cb",
    q: query,
  });
  const suggestions = data?.AS?.Results?.[0]?.Suggests;
  return Array.isArray(suggestions)
    ? suggestions.flatMap((item) =>
        typeof item?.Txt === "string" ? [item.Txt] : [],
      )
    : [];
}
