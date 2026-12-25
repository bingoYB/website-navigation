"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { listed, type Choice } from "@/utils/aiPrompt";
import "@/styles/ai.css";

const AiPickPanel = dynamic(() => import("./AiPickPanel"), { ssr: false });

/** 「让 AI 帮我选」: takes the sites of a group to an AI assistant. */
export default function AiPick(choice: Choice) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [used, setUsed] = useState(false);
  const [open, setOpen] = useState(false);
  // It picks 2 or 3 of them.
  if (listed(choice).length < 4) return null;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="ai-pick"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setUsed(true);
          setOpen(!open);
        }}
      >
        {/* The short one on phones, see styles/ai.css. */}
        <span>让 AI 帮我选</span>
        <span>问 AI</span>
        <span className="sr-only">：{choice.title}</span>
      </button>
      {used && (
        <AiPickPanel
          choice={choice}
          trigger={trigger}
          open={open}
          setOpen={setOpen}
        />
      )}
    </>
  );
}
