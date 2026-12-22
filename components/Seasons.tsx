"use client";
import { useEffect, useRef } from "react";
import type { Season } from "@/utils/almanac";

type Mote = {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
};
const tones: Record<Season, string[]> = {
  winter: ["#ffffff"],
  spring: ["#f3b6c1", "#f9d5da", "#fff1f1"],
  autumn: ["#e0a637", "#cf7f3c", "#e8c15a"],
  summer: ["#ffe58a"],
};

/** Snow, petals, fireflies or leaves over the scene, by solar-term season. */
export default function Seasons({
  season,
  dark,
}: {
  season: Season;
  dark: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    // Fireflies only make sense after dark.
    if (season === "summer" && !dark) return;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = 0;
    let height = 0;
    const fit = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * scale;
      canvas.height = height * scale;
    };
    fit();
    const count = Math.round(
      Math.min(46, width / 28) * (season === "summer" ? 0.6 : 1),
    );
    const motes: Mote[] = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 0.5 + Math.random(),
      speed: 0.5 + Math.random() * 0.8,
      drift: Math.random() * 2 - 1,
      phase: Math.random() * Math.PI * 2,
    }));
    let frame = 0;
    let last = 0;
    let visible = true;
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      // 30 fps is plenty for slow drift.
      if (time - last < 32) return;
      const step = Math.min(time - last, 80) / 1000;
      last = time;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, width, height);
      motes.forEach((mote, i) => {
        const sway = Math.sin(time / 1700 + mote.phase);
        const color = tones[season][i % tones[season].length];
        if (season === "summer") {
          mote.x += (sway * 0.012 + mote.drift * 0.006) * step;
          mote.y += Math.cos(time / 2300 + mote.phase) * 0.012 * step;
        } else {
          const fall = season === "winter" ? 24 : 32;
          mote.y += (fall * mote.speed * step) / height;
          mote.x += ((sway * 9 + mote.drift * 8 + 6) * step) / width;
        }
        if (mote.y > 1.02) {
          mote.y = -0.02;
          mote.x = Math.random();
        }
        mote.x = (mote.x + 1.02) % 1.02;
        const x = mote.x * width;
        const y =
          season === "summer"
            ? height * (0.5 + 0.45 * Math.abs(mote.y % 1))
            : mote.y * height;
        // Fade out towards the water so motes seem to land.
        const fade = Math.min(1, (1 - y / height) * 3.2);
        pen.globalAlpha = Math.max(0, fade) * (dark ? 0.75 : 0.9);
        pen.fillStyle = color;
        pen.beginPath();
        if (season === "winter") {
          pen.arc(x, y, mote.size * 1.9, 0, Math.PI * 2);
        } else if (season === "summer") {
          const glow = 0.5 + 0.5 * Math.sin(time / 620 + mote.phase * 3);
          pen.globalAlpha = glow * 0.9;
          pen.shadowColor = color;
          pen.shadowBlur = 12;
          pen.arc(x, y, 1.6, 0, Math.PI * 2);
        } else {
          pen.ellipse(
            x,
            y,
            mote.size * 4.6,
            mote.size * 2.3 * (0.45 + 0.55 * Math.abs(sway)),
            mote.phase + time / 1500,
            0,
            Math.PI * 2,
          );
        }
        pen.fill();
      });
      pen.globalAlpha = 1;
      pen.shadowBlur = 0;
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    const size = new ResizeObserver(fit);
    sight.observe(canvas);
    size.observe(canvas);
    document.addEventListener("visibilitychange", run);
    return () => {
      cancelAnimationFrame(frame);
      sight.disconnect();
      size.disconnect();
      document.removeEventListener("visibilitychange", run);
    };
  }, [season, dark]);
  return <canvas ref={ref} className="seasons" />;
}
