"use client";
import { ArrowLeft, RotateCcw } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { apiBase } from "@/utils/config";
import {
  consultPath,
  maxPicks,
  maxQuestion,
  parseQuestion,
  type ConsultError,
  type ConsultPick,
  type ConsultQuestion,
} from "@/utils/consult";
import { displayName } from "@/utils/display";
import { assistants, engineAction, type Engine } from "@/utils/engines";
import { track } from "@/utils/events";
import ConsultWaiting from "./ConsultWaiting";
import SiteIcon from "./SiteIcon";

const patience = 30_000;

const problems: Partial<Record<ConsultError["code"], string>> = {
  busy: "问得有点急，容仙人喘口气，过一会儿再问。",
  daily: "今天来问路的人太多，仙人歇下了，明天再来问吧。",
  invalid: `这一问太长了，缩到 ${maxQuestion} 个字以内再问。`,
  off: "仙人云游去了，暂时不在。",
};
const failed = "这一问没有问成，可能是网络不稳，稍后再试试。";
const nothing = "翻遍目录，没有找到合适的网站，就不硬指了。";

type Answer =
  | { kind: "picks"; picks: ConsultPick[] }
  | { kind: "problem"; message: string; again: boolean };

const problem = (code?: ConsultError["code"]): Answer => ({
  kind: "problem",
  message: problems[code] ?? failed,
  again: code === "busy" || !problems[code],
});

function isPick(pick: ConsultPick | undefined) {
  try {
    return (
      /^https?:$/.test(new URL(pick.url).protocol) &&
      typeof pick.name === "string" &&
      Boolean(pick.name) &&
      typeof pick.reason === "string"
    );
  } catch {
    return false;
  }
}

async function ask(text: string, signal: AbortSignal): Promise<Answer> {
  const question = parseQuestion(text);
  if (!question) return problem("invalid");
  const response = await fetch(apiBase + consultPath, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question } satisfies ConsultQuestion),
    signal,
  });
  const body = await response.json();
  if (!response.ok) return problem(body?.code);
  if (!Array.isArray(body?.picks)) return problem();
  const picks: ConsultPick[] = body.picks.filter(isPick).slice(0, maxPicks);
  if (!picks.length) track("action", "consult_none");
  return { kind: "picks", picks };
}

/**
 * The answer of 问仙人, in the place of the search results. The search box keeps
 * the focus and moves through the options by their ids.
 */
export default function Consult({
  question,
  selected,
  report,
  openSite,
  openEngine,
  back,
}: {
  question: string;
  selected: number;
  /** How many options there are, and what a screen reader should say. */
  report: (state: { options: number; message: string }) => void;
  openSite: (site: { url: string; name: string }) => void;
  openEngine: (engine: Engine) => void;
  back: () => void;
}) {
  const [answer, setAnswer] = useState<Answer>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let stale = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), patience);
    ask(question, controller.signal)
      .catch(() => problem())
      .then((result) => {
        clearTimeout(timer);
        if (!stale) setAnswer(result);
      });
    return () => {
      stale = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [question, attempt]);

  const picks = answer?.kind === "picks" ? answer.picks : [];
  const message =
    answer?.kind === "problem"
      ? answer.message
      : answer && !picks.length
        ? nothing
        : "";
  const again = answer?.kind === "problem" && answer.again;
  const options = answer
    ? picks.length + (again ? 1 : 0) + assistants.length
    : 0;
  useEffect(() => {
    report({
      options,
      message: !answer
        ? "仙人在翻目录，稍等片刻"
        : message || `仙人指了 ${picks.length} 个网站，用上下键选择`,
    });
  }, [report, answer, options, message, picks.length]);

  const option = (index: number) => ({
    id: "option-" + index,
    role: "option",
    "aria-selected": selected === index,
    onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
  });
  const chips = picks.length + (again ? 1 : 0);
  return (
    <>
      <p className="consult-head">
        <button
          type="button"
          className="icon"
          aria-label="返回搜索结果"
          title="返回搜索结果"
          onMouseDown={(e) => e.preventDefault()}
          onClick={back}
        >
          <ArrowLeft />
        </button>
        问仙人
        {picks.length > 0 && <small>AI 生成，仅供参考</small>}
      </p>
      {!answer && <ConsultWaiting />}
      {message && <p className="consult-message">{message}</p>}
      <div
        id="results"
        role="listbox"
        aria-label="仙人的回答"
        aria-busy={!answer}
      >
        {picks.map((pick, i) => (
          <div
            key={pick.url}
            {...option(i)}
            className="pick"
            onClick={() => openSite(pick)}
          >
            <SiteIcon url={pick.url} name={pick.name} />
            <span>
              <strong>{displayName(pick.name)}</strong>
              <span>{pick.reason}</span>
            </span>
          </div>
        ))}
        {answer && (
          <div
            className="consult-next"
            role="group"
            aria-label="或者拿这句话去问"
          >
            {again && (
              <span
                {...option(picks.length)}
                className="chip"
                onClick={() => {
                  track("action", "consult");
                  setAnswer(undefined);
                  setAttempt(attempt + 1);
                }}
              >
                <RotateCcw size={15} />
                再问一次
              </span>
            )}
            <small aria-hidden="true">
              {picks.length ? "都不合适？拿这句话去" : "也可以拿这句话去"}
            </small>
            {assistants.map((assistant, i) => (
              <span
                key={assistant.name}
                {...option(chips + i)}
                className="chip"
                onClick={() => openEngine(assistant)}
              >
                <Image
                  src={assistant.icon}
                  width={16}
                  height={16}
                  alt=""
                  unoptimized
                />
                {engineAction(assistant)}
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
