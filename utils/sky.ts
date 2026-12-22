// 天色: the look of the whole site follows the time of day. `auto` tracks the
// visitor's clock; the other modes pin one sky.
export const skies = ["dawn", "day", "dusk", "night"] as const;
export type Sky = (typeof skies)[number];
export type SkyMode = Sky | "auto";

export const skyNames: Record<SkyMode, string> = {
  auto: "随时辰",
  dawn: "晨曦",
  day: "白昼",
  dusk: "暮色",
  night: "夜色",
};

/** Hours at which each sky starts. */
export const skyHours: Record<Sky, number> = {
  dawn: 5,
  day: 7.5,
  dusk: 16.5,
  night: 19,
};
/** Representative hour used to place the sun or moon in a pinned sky. */
const pinnedHours: Record<Sky, number> = {
  dawn: 7,
  day: 10,
  dusk: 16.9,
  night: 22,
};

export const hourOf = (date: Date) => date.getHours() + date.getMinutes() / 60;

export function skyAt(hour: number): Sky {
  if (hour < skyHours.dawn || hour >= skyHours.night) return "night";
  if (hour < skyHours.day) return "dawn";
  return hour < skyHours.dusk ? "day" : "dusk";
}

/** Position of the sun (by day) or moon (by night), 0–1 across and above the
    horizon. */
export function luminary(mode: SkyMode, hour: number) {
  const h = mode === "auto" ? hour : pinnedHours[mode];
  const night = skyAt(h) === "night";
  const progress = night ? ((h + 24 - 19) % 24) / 10 : (h - 5) / 14;
  return { x: progress, y: Math.sin(Math.PI * progress) };
}

export const isSkyMode = (value: unknown): value is SkyMode =>
  value === "auto" || skies.includes(value as Sky);

/** Runs in <head> before first paint. Kept in step with `skyAt` by a test.
    `theme` is the key of the earlier light/dark switch. */
export const bootScript = `try{const d=document.documentElement.dataset,s=localStorage,n=new Date,h=n.getHours()+n.getMinutes()/60;let m=s.sky;if(!/^(auto|dawn|day|dusk|night)$/.test(m))m=s.theme==="dark"?"night":s.theme==="light"?"day":"auto";const k=m!=="auto"?m:h<${skyHours.dawn}||h>=${skyHours.night}?"night":h<${skyHours.day}?"dawn":h<${skyHours.dusk}?"day":"dusk";d.sky=k;d.skyMode=m;d.theme=k==="night"?"dark":"light";if(s.compact==="yes")d.compact="yes";if(s.motion==="reduce")d.motion="reduce"}catch{}`;

export const skyEvent = "sky-change";

/** Apply a mode to the document (no-op when nothing changes). */
export function applySky(mode: SkyMode, now = new Date()) {
  const root = document.documentElement;
  const sky = mode === "auto" ? skyAt(hourOf(now)) : mode;
  if (root.dataset.sky === sky && root.dataset.skyMode === mode) return;
  root.dataset.sky = sky;
  root.dataset.skyMode = mode;
  root.dataset.theme = sky === "night" ? "dark" : "light";
  window.dispatchEvent(new Event(skyEvent));
}

export const currentMode = (): SkyMode => {
  const mode = document.documentElement.dataset.skyMode;
  return isSkyMode(mode) ? mode : "auto";
};

/** Switch with a circular reveal from `origin`, and remember the choice. */
export function setSky(mode: SkyMode, origin?: Element | null) {
  const root = document.documentElement;
  try {
    localStorage.setItem("sky", mode);
  } catch {}
  if (
    root.dataset.motion === "reduce" ||
    !document.startViewTransition ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    applySky(mode);
    return;
  }
  const rect = origin?.getBoundingClientRect();
  root.style.setProperty(
    "--origin",
    rect
      ? rect.left + rect.width / 2 + "px " + (rect.top + rect.height / 2) + "px"
      : "50% 30%",
  );
  document.startViewTransition(() => applySky(mode));
}
