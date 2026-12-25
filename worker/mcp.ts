// MCP endpoint /mcp: AI programs look up sites of the catalog. Read-only and
// without login. Every request gets a server of its own, nothing is kept.
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  loadCatalog,
  type Catalog,
  type CatalogEnv,
  type Entry,
} from "./catalog";
import { visitorKey, type RateLimit } from "./http";

export type McpEnv = CatalogEnv & { MCP_LIMIT?: RateLimit };
export type Waiting = { waitUntil: (promise: Promise<unknown>) => void };

const productionHost = "nav.imbingo.top";
const maxBody = 16 * 1024;
const maxResults = 20;

const headers = {
  "Cache-Control": "no-store",
  // Public data without cookies: any page may ask.
  "Access-Control-Allow-Origin": "*",
};

/** One more tool call for the daily totals: a fixed label, nothing about it. */
async function countCall(env: McpEnv) {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return;
  await fetch(env.SUPABASE_URL + "/rest/v1/rpc/count_events", {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_PUBLISHABLE_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ events: [{ m: "action", l: "mcp_call" }] }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
}

// Messages of the library may quote what was asked, and logs are kept.
const silent = () => {};
const logger = { debug: silent, warn: silent };

const text = (value: unknown, isError = false) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value) }],
  ...(isError && { isError }),
});

const short = (max: number) => z.string().trim().min(1).max(max);
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

function createServer(
  origin: string,
  load: () => Promise<Catalog>,
  onCall: () => void,
) {
  const server = new McpServer(
    { name: "xianrenzhilu", title: "仙人指路", version: "1.0.0" },
    {
      logger,
      capabilities: { tools: { listChanged: false } },
      instructions:
        "仙人指路 is a hand-picked directory of useful websites for Chinese readers. Names and descriptions are mostly in Chinese, so search with Chinese keywords first. Give people the url of a site as it is; page links to its group in the directory.",
    },
  );
  const describe = ({ site, category, group }: Entry) => ({
    name: site.name,
    url: site.url,
    description: site.desc,
    category: category.title,
    group: group.title,
    page: `${origin}/nav/${category.id}?ref=mcp#${group.anchor}`,
  });
  const findCategory = (catalog: Catalog, name: string) =>
    catalog.categories.find(({ id, title }) => id === name || title === name);
  const unknown = (what: string, names: string[]) =>
    text({ error: `Unknown ${what}. Use one of: ${names.join(", ")}` }, true);
  const unknownCategory = (catalog: Catalog) =>
    unknown(
      "category",
      catalog.categories.map(({ id }) => id),
    );
  const category = short(40).describe(
    "Category id or title from list_groups, such as tools or 工具",
  );

  server.registerTool(
    "search_sites",
    {
      title: "搜索网站",
      description:
        "Search the directory for websites by name, purpose or topic. Returns name, address, description and place in the directory. Short Chinese keywords work best, such as 抠图, PDF 合并 or 论文.",
      inputSchema: z.object({
        query: short(100).describe("Keywords separated by spaces"),
        category: category.optional(),
        limit: z
          .number()
          .int()
          .min(1)
          .max(maxResults)
          .default(8)
          .describe("How many sites to return"),
      }),
      annotations,
    },
    async ({ query, category, limit }) => {
      onCall();
      const catalog = await load();
      const within = category && findCategory(catalog, category);
      if (category && !within) return unknownCategory(catalog);
      const found = catalog
        .search(query)
        .filter((entry) => !within || entry.category.id === within.id);
      return text({
        total: found.length,
        sites: found.slice(0, limit).map(describe),
      });
    },
  );

  server.registerTool(
    "list_groups",
    {
      title: "查看分类",
      description:
        "List the categories of the directory and the groups in each, with the number of sites. Use it to browse, or to find the category and group names for the other tools.",
      inputSchema: z.object({}),
      annotations,
    },
    async () => {
      onCall();
      const { categories } = await load();
      return text({
        categories: categories.map(({ id, title, sub }) => ({
          id,
          title,
          groups: sub.map((group) => ({
            id: group.slug,
            title: group.title,
            description: group.description,
            sites: group.item.length,
          })),
        })),
      });
    },
  );

  server.registerTool(
    "list_sites",
    {
      title: "查看分组里的网站",
      description:
        "List every website of one group of the directory, in the order of the page. Get the names from list_groups.",
      inputSchema: z.object({
        category,
        group: short(60).describe("Group id or title from list_groups"),
      }),
      annotations,
    },
    async ({ category, group }) => {
      onCall();
      const catalog = await load();
      const within = findCategory(catalog, category);
      if (!within) return unknownCategory(catalog);
      const chosen = within.sub.find(
        ({ slug, title }) => slug === group || title === group,
      );
      if (!chosen)
        return unknown(
          "group",
          within.sub.map(({ slug }) => slug),
        );
      return text({
        total: chosen.item.length,
        sites: chosen.item.map((site) =>
          describe({
            site,
            category: within,
            group: { title: chosen.title, anchor: chosen.slug },
          }),
        ),
      });
    },
  );
  return server;
}

export async function handleMcp(
  request: Request,
  env: McpEnv,
  ctx: Waiting,
): Promise<Response> {
  if (request.method === "OPTIONS")
    return new Response(null, {
      status: 204,
      headers: {
        ...headers,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Max-Age": "86400",
      },
    });
  const { origin, hostname } = new URL(request.url);
  // Reading a public catalog is cheap: without an answer the request may pass.
  const allowed = await env.MCP_LIMIT?.limit({
    key: visitorKey(request),
  }).catch(() => null);
  if (allowed?.success === false)
    return Response.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32000, message: "Too many requests, wait a minute" },
      },
      { status: 429, headers: { ...headers, "Retry-After": "60" } },
    );
  const handler = createMcpHandler(
    () =>
      createServer(
        origin,
        () => loadCatalog(env),
        () => {
          if (hostname === productionHost) ctx.waitUntil(countCall(env));
        },
      ),
    {
      responseMode: "json",
      maxRequestBodySize: maxBody,
      // Nothing ever changes during a connection, so there is nothing to follow.
      maxSubscriptions: 0,
      onerror: silent,
      logger,
    },
  );
  const answer = await handler.fetch(request);
  const response = new Response(answer.body, answer);
  for (const [name, value] of Object.entries(headers))
    response.headers.set(name, value);
  return response;
}
