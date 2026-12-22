export type Heading = { id: string; text: string };

const entities: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};

/** Gives the h2 headings of rendered Markdown ids and lists them, for the
    table of contents. */
export function outline(html: string) {
  const headings: Heading[] = [];
  const body = html.replace(/<h2>([^]*?)<\/h2>/g, (_, inner: string) => {
    const id = "part-" + (headings.length + 1);
    const text = inner
      .replace(/<[^>]+>/g, "")
      .replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => entities[entity]);
    headings.push({ id, text });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { body, headings };
}
