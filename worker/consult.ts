// 问仙人, /api/consult: a question in, a few sites of the catalog out. This part
// checks who asks what; worker/consultant.ts finds the answer. The contract is
// in utils/consult.ts. Questions are neither stored nor logged.
import {
  parseQuestion,
  type ConsultAnswer,
  type ConsultError,
  type ConsultPick,
  type ConsultStatus,
} from "../utils/consult";
import type { ConsultantEnv, NoAnswer } from "./consultant";
import {
  foreign,
  json,
  preflight,
  visitorKey,
  wrongMethod,
  type RateLimit,
} from "./http";

type Id = unknown;
export type ConsultEnv = ConsultantEnv & {
  CONSULT_LIMIT?: RateLimit;
  CONSULTANT?: {
    idFromName: (name: string) => Id;
    get: (
      id: Id,
      options: { locationHint: string },
    ) => { answer: (question: string) => Promise<ConsultPick[] | NoAnswer> };
  };
};

const maxBody = 2048;

const problems: Record<ConsultError["code"], [number, string]> = {
  invalid: [400, "请用一句话说说想办的事，不超过 120 个字"],
  forbidden: [403, "来源不被允许"],
  busy: [429, "问得太快了，请过一分钟再来"],
  daily: [429, "今天问的人太多，仙人歇息了，明天早上八点再来"],
  off: [503, "问仙人暂未开放"],
  failed: [502, "仙人没能答上来，请再问一次"],
};

const enabled = (env: ConsultEnv) =>
  !!(env.AI && env.CONSULTANT && env.CONSULT_LIMIT);

export async function handleConsult(
  request: Request,
  env: ConsultEnv,
): Promise<Response> {
  if (request.method === "OPTIONS") return preflight(request);
  if (request.method === "GET" || request.method === "HEAD")
    return json(request, 200, {
      enabled: enabled(env),
    } satisfies ConsultStatus);
  if (request.method !== "POST") return wrongMethod();
  const answer = await consult(request, env);
  if (typeof answer === "object")
    return json(request, 200, { picks: answer } satisfies ConsultAnswer);
  const [status, error] = problems[answer];
  return json(request, status, { error, code: answer } satisfies ConsultError);
}

async function consult(
  request: Request,
  env: ConsultEnv,
): Promise<ConsultPick[] | ConsultError["code"]> {
  if (!enabled(env)) return "off";
  if (foreign(request)) return "forbidden";
  if (Number(request.headers.get("Content-Length") || 0) > maxBody)
    return "invalid";
  const body = await request.json().catch(() => null);
  const question = parseQuestion(body?.question);
  if (!question) return "invalid";
  try {
    const { success } = await env.CONSULT_LIMIT.limit({
      key: visitorKey(request),
    });
    if (!success) return "busy";
    const main = env.CONSULTANT.idFromName("main");
    // Read once, when the object is created: most visitors are in China.
    return await env.CONSULTANT.get(main, { locationHint: "apac" }).answer(
      question,
    );
  } catch {
    // Without the count of the day no model may be called.
    return "daily";
  }
}
