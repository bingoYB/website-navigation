import type { Site } from "../data/schema";
import { displayName } from "./display";
import type { Engine } from "./engines";

// 「让 AI 帮我选」: the question a visitor takes to an AI assistant, about the
// sites of one group or topic.

export const maxListed = 20;
export const maxTask = 120;

/** What the question is about. */
export type Choice = {
  title: string;
  sites: Pick<Site, "name" | "url" | "disabled">[];
};

/** The sites that the question names: working ones, in page order. */
export const listed = ({ sites }: Choice) =>
  sites.filter((site) => !site.disabled).slice(0, maxListed);

// Shorter to read and to send; an http address keeps its protocol.
const address = (url: string) =>
  url.replace(/^https:\/\//, "").replace(/\/$/, "");

export function aiPrompt(choice: Choice, task = "", most = maxListed) {
  const wish = task.replace(/\s+/g, " ").trim();
  return [
    wish
      ? `我想办的事：${wish}`
      : `我想找「${choice.title}」方面的网站，还没想好用哪个。`,
    `请从下面这份「${choice.title}」清单里挑出最合适的 2 到 3 个，分别说说它适合什么情况、免费版有什么限制。拿不准的地方请直接说拿不准。`,
    "",
    ...listed(choice)
      .slice(0, most)
      .map(
        ({ name, url }, i) => `${i + 1}. ${displayName(name)} ${address(url)}`,
      ),
  ].join("\n");
}

/** Address that opens the assistant with the question. A list that makes it
    too long loses its last sites. */
export function aiUrl(engine: Engine, choice: Choice, task = "") {
  let most = listed(choice).length;
  let url: string;
  do {
    url = engine.searchUrl + encodeURIComponent(aiPrompt(choice, task, most));
    most--;
  } while (url.length > engine.maxUrl && most > 0);
  return url;
}
