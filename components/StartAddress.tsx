"use client";
import { Copy } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { detectBrowser } from "@/utils/browser";

const never = () => () => {};
const ownBrowser = () => detectBrowser(navigator.userAgent);
const unknown = () => undefined;

/** The address to paste, and a shortcut to the steps for this browser. */
export default function StartAddress({
  address,
  guides,
}: {
  address: string;
  guides: { id: string; title: string }[];
}) {
  const browser = useSyncExternalStore(never, ownBrowser, unknown);
  const own = guides.find(({ id }) => id === browser);
  const text = useRef<HTMLElement>(null);
  const [result, setResult] = useState("");
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(""), 4000);
    return () => clearTimeout(timer);
  }, [result]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setResult("已复制");
    } catch {
      // No clipboard access: leave the address ready for the copy shortcut.
      if (text.current) getSelection()?.selectAllChildren(text.current);
      setResult("没能自动复制，网址已选中，请手动复制");
    }
  };
  return (
    <div className="start-address">
      <code ref={text}>{address}</code>
      <button type="button" className="primary" onClick={copy}>
        <Copy size={16} />
        复制网址
      </button>
      <span role="status">{result}</span>
      {/* Always there, so naming the browser does not move the page. */}
      <p>
        {own ? (
          <>
            看你这台设备的步骤：<a href={"#" + own.id}>{own.title}</a>
          </>
        ) : (
          "复制网址，再找到你的浏览器，按步骤粘贴。"
        )}
      </p>
    </div>
  );
}
