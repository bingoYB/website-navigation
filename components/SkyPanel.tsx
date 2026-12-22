"use client";
import * as Popover from "@radix-ui/react-popover";
import { Check } from "lucide-react";
import type { RefObject } from "react";
import { usePreference } from "@/state/preferences";
import { setSky, skies, skyNames, type SkyMode } from "@/utils/sky";

const modes: SkyMode[] = ["auto", ...skies];

/** Choices of components/SkyPicker.tsx, placed beside its button. */
export default function SkyPanel({
  trigger,
  open,
  setOpen,
}: {
  trigger: RefObject<HTMLButtonElement>;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const mode = usePreference("skyMode") ?? "auto";
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Anchor virtualRef={trigger} />
      <Popover.Portal>
        <Popover.Content
          className="panel skies"
          side="top"
          align="start"
          sideOffset={12}
          collisionPadding={12}
          aria-labelledby="sky-title"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            trigger.current?.focus();
          }}
          onInteractOutside={(e) => {
            // The button closes the panel itself.
            if (trigger.current?.contains(e.target as Node)) e.preventDefault();
          }}
        >
          <p id="sky-title">天色</p>
          <div role="group" aria-labelledby="sky-title">
            {modes.map((item) => (
              <button
                key={item}
                className="sky-card"
                aria-pressed={mode === item}
                onClick={() => setSky(item, trigger.current)}
              >
                <i data-preview={item} aria-hidden="true" />
                <span>{skyNames[item]}</span>
                {mode === item && <Check size={14} />}
              </button>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
