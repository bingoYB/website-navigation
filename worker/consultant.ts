// 问仙人: the one object that answers all questions. Being the only one, it can
// keep a daily budget that holds in every Cloudflare location, and it keeps the
// embeddings of the catalog, so each text is paid for once.
//
// The question is used for the answer and forgotten: it must not reach the
// storage or the logs, and neither must messages of errors, which may quote it.
import { DurableObject } from "cloudflare:workers";
import type { ConsultPick } from "../utils/consult";
import type { CatalogEnv, Entry } from "./catalog";

export type ConsultantEnv = CatalogEnv & {
  AI?: { run: (model: string, input: object) => Promise<unknown> };
};

/** Why there is no answer, as in ConsultError. */
export type NoAnswer = "daily" | "failed";

// Workers AI gives an account 10,000 neurons a day and starts again at 00:00
// UTC. A question costs about 10, twice that when the model is asked again;
// the rest is left for other projects.
export const questionsPerDay = 300;
export const neuronsPerDay = 6000;

// Neurons per million tokens, from the pricing page of Workers AI.
const embedding = { model: "@cf/baai/bge-m3", input: 1075, output: 0 };
const writer = {
  model: "@cf/google/gemma-4-26b-a4b-it",
  input: 9091,
  output: 27273,
};
type Model = typeof writer;

const maxTokens = 320;
const batchSize = 100;
// A Worker has six connections at a time: more calls would only wait in line,
// with their time already running.
const batchesAtOnce = 4;

// How long to wait, in milliseconds. A question is embedded in one second and
// a batch in two, but now and then a call hangs for half a minute: a second one
// is faster than waiting and costs next to nothing.
const patience = { question: 3000, batch: 8000, index: 20_000, answer: 15_000 };

// Most answers are written in two or three seconds, but some take ten or more.
// After this time the model is asked once more, and the first answer counts.
const secondTry = 4000;

// So many sites without embedding do not spoil an answer: the words of the
// question still find them.
const mayMiss = 10;

type Usage = {
  meta?: { neurons?: number };
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};
type Embeddings = Usage & { data: number[][] };
type Written = Usage & { choices?: { message?: { content?: unknown } }[] };
type Day = { day: string; questions: number; neurons: number };

/** Nothing may be spent: the day is used up, or nobody knows whether it is. */
class BudgetSpent extends Error {}

const price = (model: Model, input: number, output: number) =>
  (input * model.input + output * model.output) / 1e6;

/** What a call has cost, when the answer says so. */
function costOf(model: Model, { meta, usage }: Usage) {
  if (typeof meta?.neurons === "number") return meta.neurons;
  return typeof usage?.prompt_tokens === "number"
    ? price(model, usage.prompt_tokens, usage.completion_tokens ?? maxTokens)
    : undefined;
}

/** The result of the promise, or an error once the time is over. */
function within<T>(ms: number, promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("0000: timeout")), ms);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

/** The first result of the call, or of a second one when the first is slow. */
async function hedged<T>(after: number, call: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const slow = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), after);
  });
  const first = call();
  const done = await Promise.race([first.then(() => true), slow]).finally(() =>
    clearTimeout(timer),
  );
  if (done) return first;
  // When both fail, the first one says why.
  return Promise.any([first, call()]).catch(() => first);
}

const textOf = ({ site, category, group }: Entry) =>
  `${site.name}：${site.desc}（${category.title}、${group.title}）`.slice(
    0,
    400,
  );

function similarity(a: Float32Array, b: number[]) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

export class Consultant extends DurableObject<ConsultantEnv> {
  private vectors?: Map<string, Float32Array>;
  private indexing?: Promise<void>;

  async answer(question: string): Promise<ConsultPick[] | NoAnswer> {
    try {
      const today = this.today();
      if (today.questions >= questionsPerDay) return "daily";
      this.save({ ...today, questions: today.questions + 1 });

      // Loaded with the first question, see worker/index.ts.
      const [{ loadCatalog }, picks] = await Promise.all([
        import("./catalog"),
        import("./picks"),
      ]);
      const [catalog, [vector]] = await Promise.all([
        loadCatalog(this.env),
        this.embed([question], patience.question),
      ]);
      const vectors = await this.index(catalog.entries);
      const similar = catalog.entries
        .filter((entry) => vectors.has(textOf(entry)))
        .map((entry) => ({
          entry,
          score: similarity(vectors.get(textOf(entry)), vector),
        }))
        .sort((a, b) => b.score - a.score)
        .map(({ entry }) => entry);
      const candidates = picks.chooseCandidates(
        similar,
        catalog.search(question),
      );
      const messages = picks.messagesFor(question, candidates);
      const length = messages.reduce((sum, m) => sum + m.content.length, 0);
      const written = await hedged(secondTry, () =>
        this.run<Written>(
          writer,
          {
            messages,
            max_tokens: maxTokens,
            temperature: 0,
            chat_template_kwargs: { enable_thinking: false },
            response_format: picks.answerFormat,
          },
          price(writer, length, maxTokens),
          patience.answer,
        ),
      );
      return (
        picks.readPicks(written.choices?.[0]?.message?.content, candidates) ??
        "failed"
      );
    } catch (error) {
      if (error instanceof BudgetSpent) return "daily";
      // The message starts with the code, sometimes after the name of the error.
      const code = /^(?:\w+: )*(\d{4}):/.exec(String(error?.message))?.[1];
      // 3036: the free allocation of the account is used up.
      if (code === "3036") return "daily";
      console.error("问仙人 has no answer", code ?? error?.name);
      return "failed";
    }
  }

  private today(): Day {
    const day = new Date().toISOString().slice(0, 10);
    try {
      const kept = this.ctx.storage.kv.get<Day>("day");
      return kept?.day === day ? kept : { day, questions: 0, neurons: 0 };
    } catch {
      throw new BudgetSpent();
    }
  }

  private save(day: Day) {
    try {
      this.ctx.storage.kv.put("day", day);
    } catch {
      throw new BudgetSpent();
    }
  }

  /**
   * Every call of a model goes through here. The most it can cost is booked
   * before it starts and corrected afterwards, so calls at the same time cannot
   * exceed the budget together. A call that fails stays booked in full.
   */
  private async run<T extends Usage>(
    model: Model,
    input: object,
    most: number,
    wait: number,
  ): Promise<T> {
    const before = this.today();
    if (before.neurons + most > neuronsPerDay) throw new BudgetSpent();
    this.save({ ...before, neurons: before.neurons + most });
    const answer = (await within(
      wait,
      this.env.AI.run(model.model, input),
    )) as T;
    const cost = costOf(model, answer);
    const after = this.today();
    if (cost !== undefined && after.day === before.day)
      this.save({ ...after, neurons: after.neurons - most + cost });
    return answer;
  }

  private async embed(text: string[], wait: number) {
    const length = text.reduce((sum, item) => sum + item.length, 0);
    // Chinese takes about 1.5 tokens per character with this model.
    const most = price(embedding, length * 2 + text.length * 4, 0);
    const call = () => this.run<Embeddings>(embedding, { text }, most, wait);
    return (await call().catch(call)).data;
  }

  /** The embeddings of the sites. New and changed texts are added. */
  private async index(entries: Entry[]) {
    const { kv } = this.ctx.storage;
    if (!this.vectors) {
      this.vectors = new Map();
      for (const [key, vector] of kv.list<Float32Array>({ prefix: "v:" }))
        this.vectors.set(key.slice(2), vector);
    }
    const texts = entries.map(textOf);
    const missing = texts.filter((text) => !this.vectors.has(text));
    if (!missing.length) return this.vectors;
    this.indexing ??= this.add(missing, new Set(texts)).finally(() => {
      this.indexing = undefined;
    });
    this.ctx.waitUntil(this.indexing.catch(() => {}));
    // Only the very first questions wait. When it takes too long they fail: with
    // half of the catalog the answer would be that nothing fits.
    if (missing.length > mayMiss) await within(patience.index, this.indexing);
    return this.vectors;
  }

  private async add(missing: string[], current: Set<string>) {
    const { kv } = this.ctx.storage;
    const batches: string[][] = [];
    for (let i = 0; i < missing.length; i += batchSize)
      batches.push(missing.slice(i, i + batchSize));
    const work = async () => {
      for (let batch = batches.shift(); batch; batch = batches.shift())
        (await this.embed(batch, patience.batch)).forEach((values, i) => {
          const vector = Float32Array.from(values);
          this.vectors.set(batch[i], vector);
          kv.put("v:" + batch[i], vector);
        });
    };
    // What arrived is kept, so the next question continues where this one failed.
    const workers = await Promise.allSettled(
      Array.from({ length: batchesAtOnce }, work),
    );
    const failed = workers.find(({ status }) => status === "rejected");
    if (failed) throw (failed as PromiseRejectedResult).reason;
    // Texts of removed sites are kept for a while: during an outage of the
    // database the older snapshot is in use.
    if (this.vectors.size <= current.size * 2) return;
    for (const text of [...this.vectors.keys()])
      if (!current.has(text)) {
        this.vectors.delete(text);
        kv.delete("v:" + text);
      }
  }
}
