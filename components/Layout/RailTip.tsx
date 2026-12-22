"use client";
import { useEffect, useState } from "react";
import { usePreference } from "@/state/preferences";

/**
 * Label beside the icon under the pointer or the keyboard focus while the rail
 * is folded. Rows name it with `data-tip`. One element serves all of them, and
 * it lives outside the rail, which clips its content.
 */
export default function RailTip() {
  const folded = usePreference("compact") === "yes";
  const [tip, setTip] = useState<{
    label: string;
    top: number;
    left: number;
  }>();
  useEffect(() => {
    const rail = document.getElementById("sidebar");
    if (!folded || !rail) return;
    const hide = () => setTip(undefined);
    const show = (event: Event) => {
      const target = event.target as Element;
      const row = target.closest<HTMLElement>("[data-tip]");
      const wanted =
        event instanceof PointerEvent
          ? event.pointerType !== "touch"
          : target.matches(":focus-visible");
      if (!row || !wanted) return hide();
      const { right, top, height } = row.getBoundingClientRect();
      setTip({
        label: row.dataset.tip!,
        top: top + height / 2,
        left: right + 14,
      });
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    const listeners = [
      ["pointerover", show],
      ["focusin", show],
      ["pointerleave", hide],
      ["focusout", hide],
      ["click", hide],
      ["scroll", hide],
    ] as const;
    // Capturing, since scroll events of the list inside do not bubble.
    for (const [name, listener] of listeners)
      rail.addEventListener(name, listener, name === "scroll");
    document.addEventListener("keydown", escape);
    return () => {
      for (const [name, listener] of listeners)
        rail.removeEventListener(name, listener, name === "scroll");
      document.removeEventListener("keydown", escape);
    };
  }, [folded]);
  if (!folded || !tip) return null;
  // The rows carry the same text as their accessible name.
  return (
    <div
      key={tip.label}
      className="tooltip"
      aria-hidden="true"
      style={{ top: tip.top, left: tip.left }}
    >
      {tip.label}
    </div>
  );
}
