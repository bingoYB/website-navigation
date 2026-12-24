"use client";
import { Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** A short text to copy, with a button that says how it went. */
export default function CopyField({
  value,
  noun,
  onCopy,
}: {
  value: string;
  /** What the text is, e.g. 网址. */
  noun: string;
  onCopy?: () => void;
}) {
  const text = useRef<HTMLElement>(null);
  const [result, setResult] = useState("");
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(""), 4000);
    return () => clearTimeout(timer);
  }, [result]);
  const copy = async () => {
    onCopy?.();
    try {
      await navigator.clipboard.writeText(value);
      setResult("已复制");
    } catch {
      // No clipboard access: leave the text ready for the copy shortcut.
      if (text.current) getSelection()?.selectAllChildren(text.current);
      setResult(`没能自动复制，${noun}已选中，请手动复制`);
    }
  };
  return (
    <>
      <code ref={text}>{value}</code>
      <button type="button" className="primary" onClick={copy}>
        <Copy size={16} />
        复制{noun}
      </button>
      <span role="status">{result}</span>
    </>
  );
}
