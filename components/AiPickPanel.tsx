"use client";
import * as Popover from "@radix-ui/react-popover";
import { ArrowUpRight, Copy } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState, type RefObject } from "react";
import {
  aiPrompt,
  aiUrl,
  listed,
  maxTask,
  type Choice,
} from "@/utils/aiPrompt";
import { assistants, engineAction } from "@/utils/engines";
import { track } from "@/utils/events";

const opened = () => track("action", "ai_prompt");

/** The popover of components/AiPick.tsx. */
export default function AiPickPanel({
  choice,
  trigger,
  open,
  setOpen,
}: {
  choice: Choice;
  trigger: RefObject<HTMLButtonElement>;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const id = useId();
  const links = useRef<HTMLDivElement>(null);
  const [task, setTask] = useState("");
  const [copied, setCopied] = useState<"" | "done" | "failed">("");
  const prompt = aiPrompt(choice, task);
  async function copy() {
    opened();
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied("done");
    } catch {
      setCopied("failed");
    }
  }
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setCopied("");
      }}
    >
      <Popover.Anchor virtualRef={trigger} />
      <Popover.Portal>
        <Popover.Content
          className="panel ai-panel"
          align="end"
          sideOffset={8}
          collisionPadding={12}
          aria-labelledby={id + "-title"}
          aria-describedby={id + "-about"}
          onOpenAutoFocus={(e) => {
            // On a phone the keyboard would cover the choices.
            if (!window.matchMedia("(pointer: coarse)").matches) return;
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            trigger.current?.focus();
          }}
          onInteractOutside={(e) => {
            // The button closes the panel itself.
            if (trigger.current?.contains(e.target as Node)) e.preventDefault();
          }}
        >
          <strong id={id + "-title"}>让 AI 帮我选</strong>
          <p id={id + "-about"}>
            把「{choice.title}」的 {listed(choice).length} 个网站带给 AI
            助手，请它挑 2 到 3 个。
          </p>
          <div className="field">
            <label htmlFor={id}>
              你想办什么事？<small>可选</small>
            </label>
            <input
              id={id}
              value={task}
              maxLength={maxTask}
              autoComplete="off"
              enterKeyHint="next"
              onChange={(e) => {
                setTask(e.target.value);
                setCopied("");
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                e.preventDefault();
                links.current?.querySelector("a")?.focus();
              }}
            />
          </div>
          <div className="ai-links" ref={links}>
            {assistants.map((assistant) => (
              <a
                key={assistant.name}
                href={aiUrl(assistant, choice, task)}
                target="_blank"
                rel="nofollow noopener noreferrer"
                onClick={opened}
              >
                <Image
                  src={assistant.icon}
                  width={20}
                  height={20}
                  alt=""
                  unoptimized
                />
                {engineAction(assistant)}
                <ArrowUpRight size={15} />
              </a>
            ))}
            <button type="button" onClick={copy}>
              <Copy size={17} />
              复制提示词
              <small>给豆包、DeepSeek 等</small>
            </button>
          </div>
          <p className="ai-note" role="status">
            {copied === "done"
              ? "已复制，去豆包或 DeepSeek 里粘贴就行。"
              : copied === "failed"
                ? "没能自动复制，请手动复制下面的文字："
                : ""}
          </p>
          {copied === "failed" && (
            <textarea
              className="ai-text"
              aria-label="提示词"
              readOnly
              rows={4}
              value={prompt}
              ref={(element) => {
                element?.focus();
                element?.select();
              }}
            />
          )}
          <p className="ai-note">AI 也会出错，价格和限制以官网为准。</p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
