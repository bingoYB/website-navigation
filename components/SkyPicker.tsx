"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { skies } from "@/utils/sky";
import { skyIcons } from "./skyIcons";

const SkyPanel = dynamic(() => import("./SkyPanel"), { ssr: false });

/** 天色: follow the clock, or keep one of four skies. */
export default function SkyPicker() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [used, setUsed] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        ref={trigger}
        className="icon"
        aria-label="切换天色"
        title="切换天色"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setUsed(true);
          setOpen(!open);
        }}
      >
        {/* All four are rendered; CSS shows the current one before hydration. */}
        {skies.map((sky) => {
          const Icon = skyIcons[sky];
          return <Icon key={sky} data-icon={sky} />;
        })}
      </button>
      {used && <SkyPanel trigger={trigger} open={open} setOpen={setOpen} />}
    </>
  );
}
