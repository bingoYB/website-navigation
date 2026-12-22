"use client";
import { Send } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { categoryOptions } from "@/utils/submission";

const Submit = dynamic(() => import("./Submit"), { ssr: false });

const event = "open-submit";
type Prefill = { url: string; name?: string; desc?: string; category?: string };
export type SubmitRequest = { prefill?: Prefill & { id: number } };

/**
 * Opens the dialog. Pass a prefill to suggest a site (for example a custom
 * favorite); anything else, such as a click event, opens an empty form.
 */
export const openSubmit = (prefill?: Prefill | unknown) =>
  window.dispatchEvent(new CustomEvent(event, { detail: prefill }));

export function SubmitButton() {
  return (
    <button type="button" className="primary" onClick={openSubmit}>
      <Send size={16} />
      推荐网站
    </button>
  );
}

function readPrefill(detail: unknown): SubmitRequest["prefill"] {
  if (!detail || typeof detail !== "object" || !("url" in detail)) return;
  const { url, name, desc, category } = detail as Record<string, unknown>;
  if (typeof url !== "string") return;
  const text = (value: unknown, max: number) =>
    typeof value === "string" ? value.slice(0, max) : "";
  return {
    id: Date.now(),
    url: text(url, 2048),
    name: text(name, 40),
    desc: text(desc, 200),
    category: (categoryOptions as readonly unknown[]).includes(category)
      ? (category as string)
      : "不确定",
  };
}

/** Waits for a request; the form and its controls load with the first one. */
export default function SubmitHost() {
  const [request, setRequest] = useState<SubmitRequest>();
  useEffect(() => {
    const show = (e: Event) =>
      setRequest({ prefill: readPrefill((e as CustomEvent).detail) });
    window.addEventListener(event, show);
    return () => window.removeEventListener(event, show);
  }, []);
  return request ? <Submit request={request} /> : null;
}
