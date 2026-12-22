"use client";
import { LazyMotion, MotionConfig } from "motion/react";
import { usePreference } from "@/state/preferences";

const features = () => import("./motionFeatures").then((m) => m.default);

/** Motion loads after first paint; until then `m.*` elements are static. */
export default function MotionRoot({
  children,
}: {
  children: React.ReactNode;
}) {
  const reduced = usePreference("motion") === "reduce";
  return (
    <LazyMotion features={features} strict>
      <MotionConfig
        reducedMotion={reduced ? "always" : "user"}
        transition={{ type: "spring", stiffness: 420, damping: 36 }}
      >
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
