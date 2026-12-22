"use client";
import IntentLink from "./IntentLink";
import { Bug, House, Search } from "lucide-react";
import { issuesUrl } from "@/data/links";
import { openPalette } from "./PaletteHost";

export default function Lost() {
  return (
    <div className="lost-actions">
      <IntentLink className="primary" href="/">
        <House size={17} />
        回首页
      </IntentLink>
      <button className="outline" onClick={openPalette}>
        <Search size={16} />
        快速查找
      </button>
      <a className="outline" href={issuesUrl} target="_blank" rel="noreferrer">
        <Bug size={16} />
        报告问题
      </a>
    </div>
  );
}
