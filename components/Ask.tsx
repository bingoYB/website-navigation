"use client";
import {
  ArrowUpRight,
  ImageDown,
  RefreshCw,
  Shuffle,
  Signpost,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Category } from "@/data/schema";
import { sticks } from "@/data/sticks";
import { useLiveCategories } from "@/state/catalog";
import { dailySites, dayKey } from "@/utils/dailySites";
import { displayName, summary } from "@/utils/display";
import { track } from "@/utils/events";
import { numeral } from "@/utils/numeral";
import {
  categoryOf,
  clauses,
  drawStick,
  keepStick,
  keptStick,
  stickTitle,
} from "@/utils/sticks";
import IntentLink from "./IntentLink";
import { useNow } from "./Luminary";
import Pin from "./Pin";
import Segmented from "./Segmented";
import SiteIcon, { presentable } from "./SiteIcon";
import StickPaper from "./StickPaper";
import StickPicture from "./StickPicture";
import StickTube from "./StickTube";

type Way = Pick<Category, "id" | "title" | "sub">;

/** How long the holder is shaken (styles/ask.css). */
const shaking = 1500;

const still = () =>
  document.documentElement.dataset.motion === "reduce" ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Number of the stick an address points at (/ask#46), if there is one. */
const linkedStick = () => {
  const number = Number(location.hash.slice(1));
  return sticks[number - 1] ? number : undefined;
};

/** The catalog group of a stick, unless it was removed since. */
function wayOf(ways: Way[], number: number) {
  const [category, slug] = sticks[number - 1].group.split("/");
  const way = ways.find(({ id }) => id === category);
  const group = way?.sub.find((g) => g.slug === slug);
  return (
    group && {
      group,
      title: way.title + " · " + group.title,
      href: "/nav/" + category + "#" + slug,
    }
  );
}

/** Where the stick sends you: a site of its group, another one every day. */
function Destination({ way }: { way: ReturnType<typeof wayOf> }) {
  const { group, title, href } = way;
  const now = useNow();
  const day = now && dayKey(now);
  const [skipped, setSkipped] = useState(0);
  const deck = useMemo(
    () => (day ? dailySites(group.item, day, presentable) : []),
    [group, day],
  );
  const site = deck[skipped % deck.length];
  return (
    <div className="stick-way">
      <p>
        去处
        <IntentLink href={href}>{title}</IntentLink>
      </p>
      {site && (
        <>
          <a
            key={site.url}
            className="stick-site"
            href={site.url}
            data-outbound={displayName(site.name)}
            target="_blank"
            rel="nofollow noopener noreferrer"
          >
            <SiteIcon url={site.url} name={site.name} />
            <span>
              <strong>{displayName(site.name)}</strong>
              <span>{summary(site.name, site.desc)}</span>
            </span>
            <ArrowUpRight size={18} />
          </a>
          <div className="stick-tools">
            <button
              type="button"
              className="outline"
              disabled={deck.length < 2}
              onClick={() => setSkipped(skipped + 1)}
            >
              <RefreshCw size={15} />
              换个去处
            </button>
            <Pin site={site} labelled />
          </div>
        </>
      )}
    </div>
  );
}

export default function Ask({ ways: snapshot }: { ways: Way[] }) {
  const ways = useLiveCategories(snapshot);
  const [phase, setPhase] = useState<"ready" | "shaking" | "drawn">("ready");
  const [number, setNumber] = useState<number>();
  const [asked, setAsked] = useState("any");
  const [slip, setSlip] = useState<Element>();
  const stage = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A link to a stick shows it; without one, the last stick of today is back.
  useEffect(() => {
    const open = (next: number | undefined) => {
      if (!next) return;
      clearTimeout(timer.current);
      setNumber(next);
      setPhase("drawn");
    };
    open(linkedStick() ?? keptStick(dayKey(new Date())));
    const follow = () => {
      const next = linkedStick();
      open(next);
      if (next) stage.current?.scrollIntoView();
    };
    window.addEventListener("hashchange", follow);
    return () => {
      window.removeEventListener("hashchange", follow);
      clearTimeout(timer.current);
    };
  }, []);

  const draw = () => {
    if (phase === "shaking") return;
    const all = sticks.map((_, i) => i + 1).filter((n) => wayOf(ways, n));
    const pool = all.filter((n) => asked === "any" || categoryOf(n) === asked);
    const next = drawStick(pool.length ? pool : all, number);
    track("action", "ask_draw");
    keepStick(dayKey(new Date()), next);
    // From here on the address would name another stick than the one shown.
    if (location.hash)
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    const finish = () => {
      setNumber(next);
      setPhase("drawn");
      requestAnimationFrame(() =>
        heading.current?.focus({ preventScroll: true }),
      );
    };
    if (still()) finish();
    else {
      setPhase("shaking");
      timer.current = setTimeout(finish, shaking);
    }
    // On a phone the button is far below the holder. Only once the holder is
    // back: a change of the layout would stop the scrolling.
    requestAnimationFrame(() => {
      if (stage.current?.getBoundingClientRect().top < 0)
        stage.current.scrollIntoView();
    });
  };

  const drawn = phase === "drawn" && number;
  const way = drawn ? wayOf(ways, drawn) : undefined;
  return (
    <>
      <section
        ref={stage}
        className="ask"
        data-phase={phase}
        data-cat={drawn ? categoryOf(drawn) : asked}
        aria-label="抽签"
      >
        <div className="ask-figure">
          {drawn ? (
            <StickPaper key={drawn} number={drawn} />
          ) : (
            // For the pointer; the button beside it does the same.
            <div className="ask-tube" aria-hidden="true" onClick={draw}>
              <StickTube />
            </div>
          )}
        </div>
        <div className="ask-side">
          {drawn ? (
            <>
              <h2 ref={heading} tabIndex={-1}>
                {stickTitle(drawn)}
              </h2>
              <p className="ask-says">
                <b>仙人说</b>
                {sticks[drawn - 1].says}
              </p>
              {way && <Destination key={drawn} way={way} />}
            </>
          ) : (
            <>
              <h2>{phase === "shaking" ? "摇签中" : "想问哪一路"}</h2>
              <p className="ask-lead">
                心里想着要做的事，摇出一支签。没有要紧事也行，让仙人替你挑条路。
              </p>
            </>
          )}
          <Segmented
            className="ask-ways"
            label="想问哪一路"
            value={asked}
            onChange={setAsked}
            options={[
              { value: "any", label: "随缘" },
              ...ways.map(({ id, title }) => ({ value: id, label: title })),
            ]}
          />
          <div className="ask-draw">
            <button type="button" className="primary" onClick={draw}>
              {drawn ? <Shuffle size={17} /> : <Signpost size={18} />}
              {drawn ? "再抽一支" : "抽一支签"}
            </button>
            {drawn && (
              <button
                type="button"
                className="outline"
                onClick={() => {
                  track("action", "ask_picture");
                  setSlip(stage.current.querySelector(".stick-paper"));
                }}
              >
                <ImageDown size={17} />
                存成图片
              </button>
            )}
          </div>
        </div>
        {slip && drawn && (
          <StickPicture
            key={drawn}
            number={drawn}
            slip={slip}
            close={() => setSlip(undefined)}
          />
        )}
      </section>
      <section className="racks" aria-labelledby="racks-heading">
        <h2 id="racks-heading">{numeral(sticks.length)}支签</h2>
        <p>每支签对应站内一个分组。想先看看，点一支就会翻开。</p>
        <div className="rack-row">
          {ways.map(({ id, title }) => (
            <div key={id} data-cat={id}>
              <h3>
                <IntentLink href={"/nav/" + id}>{title}</IntentLink>
              </h3>
              <ol data-cat={id}>
                {sticks.map(({ group, name, verse, source }, i) =>
                  group.startsWith(id + "/") ? (
                    <li key={group}>
                      <a
                        href={"#" + (i + 1)}
                        title={verse + source}
                        aria-current={drawn === i + 1 || undefined}
                      >
                        <small>{i + 1}</small>
                        <span>{clauses(name).join(" ")}</span>
                      </a>
                    </li>
                  ) : null,
                )}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
