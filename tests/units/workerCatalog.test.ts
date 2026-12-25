/** @jest-environment node */
import type { Category } from "../../data/schema";

const site = (name: string, more = {}) => ({
  name,
  url: `https://${name.toLowerCase()}.example/`,
  desc: name + " 的介绍",
  ...more,
});
const tree = [
  { id: "often", title: "常用", sub: [{ title: "常用", item: [site("Hidden")] }] },
  { id: "secret", title: "隐藏", listed: false, sub: [{ title: "组", item: [site("Unlisted")] }] },
  {
    id: "tools",
    title: "工具",
    sub: [
      { slug: "image", title: "图片", item: [site("Paint"), site("Closed", { disabled: true })] },
      { slug: "office", title: "办公", item: [site("Paint"), site("Sheet")] },
    ],
  },
] as unknown as Category[];
const env = { SUPABASE_URL: "https://db.example", SUPABASE_PUBLISHABLE_KEY: "public" };

const stored = new Map<string, Response>();
const database = jest.fn();

/** A fresh copy of the module: it keeps the catalog in memory. */
async function start() {
  jest.resetModules();
  return import("../../worker/catalog");
}

beforeEach(() => {
  stored.clear();
  database.mockReset().mockImplementation(async () => Response.json(tree));
  Object.assign(globalThis, {
    // Not the mock itself: jest.resetModules() clears mocks that are global.
    fetch: (...args: unknown[]) => database(...args),
    caches: {
      default: {
        match: async (key: string) => stored.get(key)?.clone(),
        put: async (key: string, response: Response) => void stored.set(key, response),
      },
    },
  });
});
afterEach(() => jest.useRealTimers());

test("leaves out hidden categories and sites, and lists an address once", async () => {
  const { buildCatalog } = await start();
  const { categories, entries, search } = buildCatalog(tree);
  expect(categories.map(({ id }) => id)).toEqual(["tools"]);
  expect(entries.map(({ site, group }) => [site.name, group.anchor])).toEqual([
    ["Paint", "image"],
    ["Sheet", "office"],
  ]);
  expect(search("paint").map(({ site }) => site.name)).toEqual(["Paint"]);
  expect(search("closed")).toEqual([]);
});

test("asks the database once and keeps the answer in memory and in the cache", async () => {
  const { loadCatalog } = await start();
  const first = await loadCatalog(env);
  expect(first.entries).toHaveLength(2);
  expect(await loadCatalog(env)).toBe(first);
  // Another instance in the same data center.
  expect((await (await start()).loadCatalog(env)).entries).toHaveLength(2);
  expect(database).toHaveBeenCalledTimes(1);
  expect([...stored.values()][0].headers.get("Cache-Control")).toBe("max-age=600");
});

test.each([
  ["is down", async () => new Response("", { status: 503 })],
  ["does not answer", () => Promise.reject(new Error("timeout"))],
  ["answers nonsense", async () => Response.json([{ id: 1 }])],
  ["answers with nothing", async () => Response.json([])],
])("uses the snapshot of the build when the database %s", async (_, answer) => {
  database.mockImplementation(answer);
  const { loadCatalog } = await start();
  expect((await loadCatalog(env)).entries.length).toBeGreaterThan(500);
  expect(stored.size).toBe(0);
});

test("keeps the last catalog during an outage and tries again after a minute", async () => {
  jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
  const { loadCatalog } = await start();
  await loadCatalog(env);
  stored.clear();
  database.mockImplementation(async () => new Response("", { status: 503 }));
  jest.advanceTimersByTime(601_000);
  expect((await loadCatalog(env)).entries).toHaveLength(2);
  database.mockImplementation(async () => Response.json(tree.slice(2)));
  jest.advanceTimersByTime(61_000);
  await loadCatalog(env);
  expect(database).toHaveBeenCalledTimes(3);
});

test("does without the database when it is not configured, as in previews", async () => {
  const { loadCatalog } = await start();
  expect((await loadCatalog({})).entries.length).toBeGreaterThan(500);
  expect(database).not.toHaveBeenCalled();
});
