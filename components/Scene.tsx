"use client";
import { useEffect, useRef, useState } from "react";
import { usePreference } from "@/state/preferences";
import {
  doubleHour,
  lunarDate,
  seasonOf,
  solarTermIndex,
  solarTerms,
} from "@/utils/almanac";
import { currentMode, hourOf, luminary } from "@/utils/sky";
import { poems } from "@/data/poems";
import { Luminary, useNow } from "./Luminary";
import Seasons from "./Seasons";

function Landscape({ now }: { now?: Date }) {
  const ref = useRef<HTMLDivElement>(null);
  const sky = usePreference("sky");
  usePreference("skyMode");
  const reduced = usePreference("motion") === "reduce";
  const [still, setStill] = useState(true);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const calm = still || reduced;
  // Depth: far and near layers follow the pointer by different amounts.
  useEffect(() => {
    const scene = ref.current;
    if (!scene || calm || !matchMedia("(hover: hover)").matches) return;
    let frame = 0;
    const move = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        scene.style.setProperty(
          "--px",
          (event.clientX / window.innerWidth - 0.5).toFixed(3),
        );
        scene.style.setProperty(
          "--py",
          (event.clientY / window.innerHeight - 0.5).toFixed(3),
        );
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, [calm]);
  const spot = now ? luminary(currentMode(), hourOf(now)) : null;
  return (
    <div aria-hidden="true" className="scene" ref={ref} data-ready={!!now}>
      <div className="stars" />
      <Luminary now={now} spot={spot} />
      <div className="clouds" />
      <svg className="birds" viewBox="0 0 110 48" fill="currentColor">
        <path d="M4 23Q15 22 21 29Q25 20 36 18Q25 23 22 33Q14 26 4 23M51 8Q60 7 65 13Q68 6 77 6Q69 9 66 17Q60 11 51 8M76 34Q83 33 87 38Q92 32 98 33Q92 35 87 41Q83 36 76 34" />
      </svg>
      <div className="land">
        <div className="land-art" />
        <div className="land-wash" />
        <i className="lamps" />
        <svg className="boat" viewBox="0 0 85 54">
          <path d="M0 42Q38 49 81 41L70 48H12Z" fill="#333d49" />
          <path d="M42 3V44" stroke="#694e37" strokeWidth="1.6" />
          <path d="M40 4Q27 22 16 37L40 36Z" fill="#cf951b" />
          <path d="M45 10Q53 26 65 35L45 36Z" fill="#fcd133" />
          <path d="M12 50L78 50L39 53Z" opacity=".25" fill="#364967" />
        </svg>
      </div>
      <div className="mist" />
      {now && !calm && (
        <Seasons
          season={seasonOf(solarTermIndex(now))}
          dark={sky === "night"}
        />
      )}
    </div>
  );
}

/** Colophon of the painting: couplet and vermilion seal of the solar term. */
function Colophon({ now }: { now: Date }) {
  const term = solarTerms[solarTermIndex(now)];
  const { lines: couplet, author, title } = poems[term];
  return (
    <figure
      className="colophon"
      title={author + "《" + title + "》"}
      aria-label={
        term + "，" + couplet.join("，") + "。" + author + "《" + title + "》"
      }
    >
      <blockquote aria-hidden="true">
        {couplet.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </blockquote>
      <figcaption aria-hidden="true">
        <span>{author}</span>
        <b className="seal">{term}</b>
      </figcaption>
    </figure>
  );
}

export default function Scene() {
  const now = useNow();
  const time = now?.toTimeString().slice(0, 5) ?? "––:––";
  const lunar = now && lunarDate(now);
  return (
    <>
      <Landscape now={now} />
      {now && <Colophon now={now} />}
      <div className="clock" role="timer" aria-label={"当前时间 " + time}>
        {Array.from(time, (char, i) => (
          <span key={i + char} className={char === ":" ? "colon" : undefined}>
            {char}
          </span>
        ))}
      </div>
      <p className="date">
        {now && (
          <>
            <span>
              {now.toLocaleDateString("zh-CN", {
                month: "long",
                day: "numeric",
              })}
            </span>
            <span>{now.toLocaleDateString("zh-CN", { weekday: "long" })}</span>
            {lunar && <span>{lunar}</span>}
            <span>{doubleHour(now)}</span>
            <span className="date-term">{solarTerms[solarTermIndex(now)]}</span>
          </>
        )}
      </p>
    </>
  );
}
