/** @jest-environment node */
import catalog from "../../data/catalog.json";
import type { ConsultPick } from "../../utils/consult";
import { Consultant, neuronsPerDay, questionsPerDay } from "../../worker/consultant";

jest.mock(
  "cloudflare:workers",
  () => ({
    DurableObject: class {
      constructor(
        protected ctx: unknown,
        protected env: unknown,
      ) {}
    },
  }),
  { virtual: true },
);

const question = "想给照片去掉背景";
const day = () => new Date().toISOString().slice(0, 10);
type Input = { text?: string[]; messages?: { content: string }[] };

/** An object with a storage of its own and models that answer as told. */
function start({ kept = {}, write = () => '{"picks":[{"n":1,"reason":"适合你"}]}' as unknown } = {}) {
  const store = new Map<string, unknown>(Object.entries(kept));
  const waiting: Promise<unknown>[] = [];
  const storage = {
    kv: {
      get: jest.fn((key: string) => structuredClone(store.get(key))),
      put: jest.fn((key: string, value: unknown) => void store.set(key, structuredClone(value))),
      delete: jest.fn((key: string) => store.delete(key)),
      list: ({ prefix }: { prefix: string }) =>
        [...store].filter(([key]) => key.startsWith(prefix)),
    },
  };
  const run = jest.fn(async (_model: string, { text }: Input): Promise<unknown> => {
    // Texts with the same words point the same way.
    if (text)
      return {
        data: text.map((t) => [/背景|抠图/.test(t) ? 1 : 0, 0.1]),
        meta: { neurons: text.length * 0.1 },
      };
    const content = await write();
    return {
      choices: [{ message: { content } }],
      usage: { prompt_tokens: 900, completion_tokens: 60 },
    };
  });
  const ctx = { storage, waitUntil: (promise: Promise<unknown>) => void waiting.push(promise) };
  const object = new Consultant(ctx as unknown as DurableObjectState, { AI: { run } });
  const calls = (kind: keyof Input) => run.mock.calls.filter(([, input]) => input[kind]);
  return { object, store, storage, run, waiting, calls };
}
type Day = { day: string; questions: number; neurons: number };

let log: jest.SpyInstance;
beforeEach(() => {
  log = jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  log.mockRestore();
  jest.useRealTimers();
});

test("answers with a site of the catalog", async () => {
  const { object, calls } = start();
  const picks = (await object.answer(question)) as ConsultPick[];
  expect(picks).toHaveLength(1);
  const urls = catalog.flatMap(({ sub }) => sub.flatMap(({ item }) => item.map(({ url }) => url)));
  expect(urls).toContain(picks[0].url);
  expect(picks[0].reason).toBe("适合你");
  const [[, { messages }]] = calls("messages");
  expect(messages[1].content).toMatch(/1\. .*\n2\. /);
});

test("embeds the catalog once, also over a restart", async () => {
  const { object, store, calls } = start();
  await object.answer(question);
  const batches = calls("text").length;
  expect(batches).toBeGreaterThan(5);
  await object.answer(question);
  expect(calls("text")).toHaveLength(batches + 1);

  const restarted = start({ kept: Object.fromEntries(store) });
  await restarted.object.answer(question);
  expect(restarted.calls("text")).toHaveLength(1);
});

test("never has more than five calls under way", async () => {
  const { object, run } = start();
  const answer = run.getMockImplementation();
  let open = 0;
  let most = 0;
  run.mockImplementation(async (...args) => {
    most = Math.max(most, ++open);
    await new Promise((done) => setTimeout(done, 1));
    open--;
    return answer(...args);
  });
  await object.answer(question);
  expect(most).toBeLessThanOrEqual(5);
});

test("an index that is not complete gives no answer, and the next question completes it", async () => {
  const { object, run, store, waiting } = start();
  const answer = run.getMockImplementation();
  const failing: string[] = [];
  run.mockImplementation(async (model, input) => {
    // The first batch fails, and so does its second attempt.
    if (input.text?.length > 1 && failing.length < 2 && [undefined, input.text[0]].includes(failing[0])) {
      failing.push(input.text[0]);
      throw new Error("3040: Capacity");
    }
    return answer(model, input);
  });
  expect(await object.answer(question)).toBe("failed");
  await Promise.all(waiting);
  const vectors = () => [...store.keys()].filter((key) => key.startsWith("v:")).length;
  const partly = vectors();
  expect(partly).toBeGreaterThan(300);
  expect(await object.answer(question)).toHaveLength(1);
  expect(vectors()).toBeGreaterThan(partly);
});

test("a few new sites do not hold up the answer", async () => {
  const { object, store } = start();
  await object.answer(question);
  const kept = Object.fromEntries(store);
  const [gone] = Object.keys(kept).filter((key) => key.startsWith("v:"));
  delete kept[gone];
  const next = start({ kept });
  const answer = next.run.getMockImplementation();
  let release: () => void;
  const held = new Promise<void>((done) => (release = done));
  let singles = 0;
  next.run.mockImplementation(async (model, input) => {
    if (input.text && ++singles === 2) await held;
    return answer(model, input);
  });
  expect(await next.object.answer(question)).toHaveLength(1);
  expect(next.store.has(gone)).toBe(false);
  release();
  await Promise.all(next.waiting);
  expect(next.store.has(gone)).toBe(true);
});

test("stops after the questions of the day and starts again at midnight UTC", async () => {
  const kept = { day: { day: day(), questions: questionsPerDay - 1, neurons: 0 } };
  const { object, run, store } = start({ kept });
  expect(await object.answer(question)).toHaveLength(1);
  const calls = run.mock.calls.length;
  expect(await object.answer(question)).toBe("daily");
  expect(run).toHaveBeenCalledTimes(calls);
  store.set("day", { ...(store.get("day") as Day), day: "2000-01-01" });
  expect(await object.answer(question)).toHaveLength(1);
  expect(store.get("day")).toMatchObject({ day: day(), questions: 1 });
});

test("questions at the same time cannot pass the limit together", async () => {
  const kept = { day: { day: day(), questions: questionsPerDay - 2, neurons: 0 } };
  const { object } = start({ kept });
  const answers = await Promise.all(Array.from({ length: 5 }, () => object.answer(question)));
  expect(answers.filter((answer) => answer === "daily")).toHaveLength(3);
});

test("the cost is booked before a call and corrected afterwards", async () => {
  const { object, run, store } = start();
  const answer = run.getMockImplementation();
  const booked: number[] = [];
  run.mockImplementation(async (model, input) => {
    booked.push((store.get("day") as Day).neurons);
    return answer(model, input);
  });
  await object.answer(question);
  const before = (store.get("day") as Day).neurons;
  await object.answer(question);
  // 900 tokens in and 60 out with gemma, 0.1 for the embedding.
  expect((store.get("day") as Day).neurons - before).toBeCloseTo(9.92, 1);
  expect(booked[booked.length - 1]).toBeGreaterThan(before + 9.92);
});

test("the budget of the day ends before the free allocation does", async () => {
  const { object, store } = start();
  await object.answer(question);
  const full = { day: day(), questions: 10, neurons: neuronsPerDay - 5 };
  store.set("day", full);
  const { calls } = start({ kept: Object.fromEntries(store) });
  const late = start({ kept: Object.fromEntries(store) });
  expect(await late.object.answer(question)).toBe("daily");
  expect(late.calls("messages")).toEqual([]);
  expect(calls("text")).toEqual([]);
  // Even when the model is asked twice for every other question.
  expect(questionsPerDay * 12 * 1.5).toBeLessThan(neuronsPerDay);
  expect(neuronsPerDay).toBeLessThan(10_000);
});

test("a storage that fails means no call of a model", async () => {
  for (const broken of ["get", "put"] as const) {
    const { object, storage, run } = start();
    storage.kv[broken].mockImplementation(() => {
      throw new Error("storage is down");
    });
    expect(await object.answer(question)).toBe("daily");
    expect(run).not.toHaveBeenCalled();
  }
});

test.each([
  ["3036: you have used up your daily free allocation", "daily"],
  ["AiError: 3036: you have used up your daily free allocation", "daily"],
  ["3040: Capacity temporarily exceeded", "failed"],
  [`something about ${question}`, "failed"],
])("%s", async (message, expected) => {
  const { object } = start({ write: () => Promise.reject(new Error(message)) });
  expect(await object.answer(question)).toBe(expected);
});

test.each(["", "对不起", '{"picks":"none"}', null])("an answer out of form: %s", async (text) => {
  expect(await start({ write: () => text }).object.answer(question)).toBe("failed");
});

test("does not wait for a model that hangs", async () => {
  const { object, waiting } = start();
  await object.answer(question);
  await Promise.all(waiting);
  jest.useFakeTimers();
  const hanging = start({ write: () => new Promise(() => {}) });
  const answer = hanging.object.answer(question);
  await jest.advanceTimersByTimeAsync(20_000);
  expect(await answer).toBe("failed");
  expect(hanging.calls("messages")).toHaveLength(2);
});

test("asks a second time when the first answer is slow, and takes the one that comes first", async () => {
  jest.useFakeTimers();
  const good = '{"picks":[{"n":1,"reason":"适合你"}]}';
  let asked = 0;
  const { object, calls } = start({
    write: () => (++asked === 1 ? new Promise(() => {}) : good),
  });
  const answer = object.answer(question);
  await jest.advanceTimersByTimeAsync(3900);
  expect(calls("messages")).toHaveLength(1);
  await jest.advanceTimersByTimeAsync(200);
  expect(await answer).toHaveLength(1);
  expect(calls("messages")).toHaveLength(2);
});

test("a second call that fails does not spoil a slow first answer", async () => {
  jest.useFakeTimers();
  const good = '{"picks":[{"n":1,"reason":"适合你"}]}';
  let asked = 0;
  const { object } = start({
    write: () =>
      ++asked === 1
        ? new Promise((done) => setTimeout(() => done(good), 6000))
        : Promise.reject(new Error("3040: Capacity temporarily exceeded")),
  });
  const answer = object.answer(question);
  await jest.advanceTimersByTimeAsync(6100);
  expect(await answer).toHaveLength(1);
});

test("a call that fails at once is not repeated", async () => {
  const { object, calls } = start({ write: () => Promise.reject(new Error("3040: Capacity")) });
  expect(await object.answer(question)).toBe("failed");
  expect(calls("messages")).toHaveLength(1);
});

test("the question reaches neither the storage nor the log", async () => {
  const quoting = () => Promise.reject(new Error(`5000: cannot answer "${question}"`));
  for (const write of [undefined, quoting]) {
    const { object, storage } = start({ write });
    await object.answer(question);
    expect(JSON.stringify(storage.kv.put.mock.calls.map(([key]) => key))).not.toContain(question);
    expect(JSON.stringify(storage.kv.put.mock.calls.filter(([key]) => key === "day"))).not.toContain(question);
  }
  expect(log).toHaveBeenCalledWith("问仙人 has no answer", "5000");
  expect(JSON.stringify(log.mock.calls)).not.toContain(question);
});
