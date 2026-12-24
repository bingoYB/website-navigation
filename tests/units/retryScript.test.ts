import { retryScript } from "../../utils/retryScript";

const file = (name: string) =>
  "https://nav.example.com/_next/static/chunks/" + name;

/** Runs the head script against a page load; returns what it did. */
async function load({
  errors = [] as object[],
  timeline = [] as object[],
  answers = [] as (boolean | "offline")[],
  storage = {} as Record<string, unknown>,
}) {
  const listeners: Record<string, (event: object) => void> = {};
  const reload = jest.fn();
  const fetched: string[] = [];
  const timers: (() => Promise<void>)[] = [];
  new Function(
    "addEventListener",
    "removeEventListener",
    "performance",
    "fetch",
    "setTimeout",
    "sessionStorage",
    "location",
    retryScript,
  )(
    (type: string, listener: () => void) => (listeners[type] = listener),
    (type: string) => delete listeners[type],
    { getEntriesByType: () => timeline },
    async (url: string, { cache }: RequestInit) => {
      expect(cache).toBe("reload");
      fetched.push(url);
      const answer = answers.shift() ?? true;
      if (answer === "offline") throw new TypeError("Failed to fetch");
      return { ok: answer };
    },
    (check: () => Promise<void>) => timers.push(check),
    storage,
    { reload },
  );
  for (const target of errors) listeners.error({ target });
  listeners.load({});
  const settle = () => new Promise((done) => setImmediate(done));
  await settle();
  let waits = 0;
  while (timers.length && waits < 100) {
    waits++;
    await timers.shift()!();
    await settle();
  }
  return { reloads: reload.mock.calls.length, fetched, waits, listeners };
}

test("a page with all its files is left alone", async () => {
  const { reloads, fetched, listeners } = await load({
    // A runtime error, a broken picture and a blocked third-party script.
    errors: [
      {},
      { src: "https://nav.example.com/icons/a.png" },
      { src: "https://other.example.com/x.js" },
    ],
    timeline: [
      { name: file("a.js"), responseStatus: 200 },
      { name: file("b.js"), responseStatus: 0 },
      { name: file("c.js") },
      { name: "https://nav.example.com/icons/a.png", responseStatus: 404 },
    ],
  });
  expect(fetched).toEqual([]);
  expect(reloads).toBe(0);
  // Failures after the first load (a panel opened later) never reload a page.
  expect(listeners.error).toBeUndefined();
});

test("missing files are fetched again, then the page reloads once", async () => {
  const { reloads, fetched } = await load({
    errors: [{ src: file("a.js") }, { href: file("b.css") }],
    // Failed before the script could listen; the first one is known already.
    timeline: [
      { name: file("a.js"), responseStatus: 404 },
      { name: file("c.js"), responseStatus: 404 },
    ],
  });
  expect(fetched).toEqual([file("a.js"), file("b.css"), file("c.js")]);
  expect(reloads).toBe(1);
});

test("waits for files that are not there yet, and gives up after a while", async () => {
  const errors = [{ src: file("a.js") }, { src: file("b.js") }];
  const soon = await load({ errors, answers: [true, false, "offline", true] });
  // Only the one still missing is asked for again.
  expect(soon.fetched.slice(2)).toEqual([file("b.js"), file("b.js")]);
  expect(soon.reloads).toBe(1);
  const never = await load({ errors, answers: Array(99).fill(false) });
  expect(never.waits).toBe(20);
  expect(never.reloads).toBe(0);
});

test("stops reloading after three times in one tab, or without storage", async () => {
  const errors = [{ src: file("a.js") }];
  const storage = {};
  const reloads = [];
  for (let i = 0; i < 5; i++)
    reloads.push((await load({ errors, storage })).reloads);
  expect(reloads).toEqual([1, 1, 1, 0, 0]);
  const blocked = Object.defineProperty({}, "retries", {
    get() {
      throw new Error("SecurityError");
    },
  });
  expect((await load({ errors, storage: blocked })).reloads).toBe(0);
});
