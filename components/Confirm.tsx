"use client";
import { TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Question = {
  title: string;
  text: string;
  /** What the action touches, listed in full. */
  items?: string[];
  action: string;
};

/** Asks before an action that cannot be undone. Render `dialog`, await `ask`. */
export function useConfirm() {
  const [open, setOpen] = useState<{
    question: Question;
    answer: (yes: boolean) => void;
  }>();
  const ask = (question: Question) =>
    new Promise<boolean>((resolve) =>
      setOpen({
        question,
        answer(yes) {
          setOpen(undefined);
          resolve(yes);
        },
      }),
    );
  return { ask, dialog: open ? <Confirm {...open} /> : null };
}

function Confirm({
  question: { title, text, items, action },
  answer,
}: {
  question: Question;
  answer: (yes: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    cancel.current?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      onClose={() => answer(false)}
      onClick={(e) => {
        if (e.target === e.currentTarget) answer(false);
      }}
    >
      <div className="dialog-body confirm">
        <h2 id="confirm-title">
          <TriangleAlert aria-hidden="true" />
          {title}
        </h2>
        <p id="confirm-text">{text}</p>
        {!!items?.length && (
          <ul tabIndex={0} aria-label="涉及的条目">
            {items.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        )}
        <div className="confirm-actions">
          <button
            ref={cancel}
            className="outline"
            onClick={() => answer(false)}
          >
            取消
          </button>
          <button className="danger-fill" onClick={() => answer(true)}>
            {action}
          </button>
        </div>
      </div>
    </dialog>
  );
}
