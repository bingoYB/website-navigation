// 问仙人: a visitor describes what they want to do and gets a few sites of the
// catalog with a reason each. Shared by worker/consult.ts and the search box.

export const consultPath = "/api/consult";
export const maxQuestion = 120;
export const maxPicks = 4;

/** GET: whether the feature is on. It is off in previews and on forks without AI. */
export type ConsultStatus = { enabled: boolean };

/** POST body. */
export type ConsultQuestion = { question: string };

/** The url is always the one of a site in the catalog, never the model's. */
export type ConsultPick = { url: string; name: string; reason: string };

/** 200: no picks means that nothing in the catalog fits. */
export type ConsultAnswer = { picks: ConsultPick[] };

/** Any other status. "busy": this visitor asks too fast. "daily": the day's quota is used up. */
export type ConsultError = {
  error: string;
  code: "invalid" | "forbidden" | "busy" | "daily" | "off" | "failed";
};

/** One line without control characters; null when empty or too long. */
export function parseQuestion(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/[\p{Cc}\s]+/gu, " ").trim();
  return text && Array.from(text).length <= maxQuestion ? text : null;
}
