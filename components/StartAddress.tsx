"use client";
import { useSyncExternalStore } from "react";
import CopyField from "./CopyField";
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
  return (
    <div className="copy-box">
      <CopyField value={address} noun="网址" />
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
