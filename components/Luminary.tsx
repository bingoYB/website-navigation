"use client";
import { useEffect, useState } from "react";
import { moonPath, moonPhase } from "@/utils/almanac";

/** Current time, updated on each minute. Undefined until mounted. */
export function useNow() {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    let timer: number;
    const tick = () => {
      setNow(new Date());
      timer = window.setTimeout(tick, 60000 - (Date.now() % 60000));
    };
    tick();
    // Timers sleep with the tab: catch up as soon as it is visible again.
    const wake = () => {
      if (document.hidden) return;
      window.clearTimeout(timer);
      tick();
    };
    document.addEventListener("visibilitychange", wake);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  return now;
}

/** The sun, or at night the moon in its real phase. */
export function Luminary({
  now,
  spot,
}: {
  now?: Date;
  /** Place on the arc (utils/sky.ts). Left out, CSS decides. */
  spot?: { x: number; y: number } | null;
}) {
  return (
    <div
      className="luminary"
      style={
        spot
          ? ({
              "--sun-x": spot.x.toFixed(3),
              "--sun-y": spot.y.toFixed(3),
            } as React.CSSProperties)
          : undefined
      }
    >
      <i className="sun-disc" />
      <svg className="moon-disc" viewBox="-50 -50 100 100">
        <circle r="46" fill="currentColor" opacity=".13" />
        <path
          d={moonPath(moonPhase(now?.getTime() ?? 0), 46)}
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

/** Luminary at rest above the vista of an inner page. */
export default function Light() {
  return <Luminary now={useNow()} />;
}
