/** @jest-environment node */
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { handleMcp } from "../../worker/mcp";

const preview = "https://preview.example.workers.dev/mcp";
const production = "https://nav.imbingo.top/mcp";
const database = {
  SUPABASE_URL: "https://db.example",
  SUPABASE_PUBLISHABLE_KEY: "public",
};
const outside = jest.fn<Promise<Response>, [url: string, init: RequestInit]>();
const waiting: Promise<unknown>[] = [];
const ctx = { waitUntil: (promise: Promise<unknown>) => void waiting.push(promise) };

beforeEach(() => {
  waiting.length = 0;
  outside.mockReset().mockImplementation(async () => new Response("", { status: 500 }));
  jest.spyOn(globalThis, "fetch").mockImplementation(outside as unknown as typeof fetch);
});
afterEach(() => jest.restoreAllMocks());

async function connect(mode: "legacy" | { pin: string }, address = preview, env = {}) {
  const client = new Client({ name: "test", version: "1" }, { versionNegotiation: { mode } });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(address), {
      fetch: (url, init) => handleMcp(new Request(url, init), env, ctx),
    }),
  );
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = await client.callTool({ name, arguments: args });
    const [content] = result.content as { type: string; text: string }[];
    return { failed: !!result.isError, text: content.text };
  };
  return { client, call, read: async (...args: Parameters<typeof call>) => JSON.parse((await call(...args)).text) };
}

describe.each([
  ["the previous protocol", "legacy" as const],
  ["the current protocol", { pin: "2026-07-28" }],
])("%s", (_, mode) => {
  test("offers three tools that only read", async () => {
    const { client } = await connect(mode);
    const { tools } = await client.listTools();
    expect(tools.map(({ name }) => name)).toEqual(["search_sites", "list_groups", "list_sites"]);
    for (const { description, annotations } of tools) {
      expect(description).toBeTruthy();
      expect(annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
    }
  });

  test("finds sites and lists the groups they are in", async () => {
    const { read } = await connect(mode);
    const { total, sites } = await read("search_sites", { query: "pdf", limit: 2 });
    expect(sites).toHaveLength(2);
    expect(total).toBeGreaterThan(2);
    const { categories } = await read("list_groups");
    expect(categories.map(({ id }) => id)).not.toContain("often");
    for (const site of sites) {
      const category = categories.find(({ title }) => title === site.category);
      const group = category.groups.find(({ title }) => title === site.group);
      expect(site.page).toBe(
        `https://preview.example.workers.dev/nav/${category.id}?ref=mcp#${group.id}`,
      );
      const listed = await read("list_sites", { category: category.id, group: group.id });
      expect(listed.total).toBe(group.sites);
      expect(listed.sites).toContainEqual(site);
    }
  });
});

test("a category narrows the search, by id or by title", async () => {
  const { read } = await connect("legacy");
  const byId = await read("search_sites", { query: "pdf", category: "tools", limit: 20 });
  expect(new Set(byId.sites.map(({ category }) => category))).toEqual(new Set(["工具"]));
  expect(await read("search_sites", { query: "pdf", category: "工具", limit: 20 })).toEqual(byId);
});

test("bad input is answered with an error that helps", async () => {
  const { call } = await connect("legacy");
  for (const args of [
    {},
    { query: " " },
    { query: "x".repeat(101) },
    { query: "pdf", limit: 21 },
    { query: "pdf", limit: 1.5 },
  ])
    expect((await call("search_sites", args)).failed).toBe(true);
  const category = await call("search_sites", { query: "pdf", category: "nope" });
  expect(category).toMatchObject({ failed: true, text: expect.stringContaining("tools") });
  const group = await call("list_sites", { category: "tools", group: "nope" });
  expect(group).toMatchObject({ failed: true, text: expect.stringContaining("image") });
});

test("a call is counted on the production host only, without its content", async () => {
  await (await connect("legacy", preview, database)).call("search_sites", { query: "secret words" });
  const counted = () => outside.mock.calls.filter(([url]) => String(url).includes("count_events"));
  expect(counted()).toEqual([]);

  const { client, call } = await connect("legacy", production, database);
  await client.listTools();
  expect(counted()).toEqual([]);
  await call("search_sites", { query: "secret words" });
  expect(counted()).toHaveLength(1);
  expect(counted()[0][1].body).toBe('{"events":[{"m":"action","l":"mcp_call"}]}');
  expect(JSON.stringify(outside.mock.calls)).not.toContain("secret");
  await Promise.all(waiting);
});

test("a visitor who asks too often has to wait; a broken limiter stops nobody", async () => {
  const post = (limit: () => Promise<{ success: boolean }>) =>
    handleMcp(
      new Request(preview, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      }),
      { MCP_LIMIT: { limit } },
      ctx,
    );
  const refused = await post(async () => ({ success: false }));
  expect(refused.status).toBe(429);
  expect(refused.headers.get("Retry-After")).toBe("60");
  expect((await post(async () => ({ success: true }))).status).toBe(200);
  expect((await post(() => Promise.reject(new Error("down")))).status).toBe(200);
});

test("only POST with a body of modest size is accepted, from any page", async () => {
  const send = (init: RequestInit) => handleMcp(new Request(preview, init), {}, ctx);
  expect((await send({})).status).toBe(405);
  expect((await send({ method: "DELETE" })).status).toBe(405);
  const preflight = await send({ method: "OPTIONS" });
  expect(preflight.status).toBe(204);
  expect(preflight.headers.get("Access-Control-Allow-Origin")).toBe("*");
  const big = await send({
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "x".repeat(17_000) }),
  });
  expect(big.status).toBe(413);
});
