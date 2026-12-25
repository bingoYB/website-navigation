"use client";
import CopyField from "@/components/CopyField";
import { track } from "@/utils/events";

export default function McpAddress({ address }: { address: string }) {
  return (
    <div className="copy-box">
      <CopyField
        value={address}
        noun="地址"
        onCopy={() => track("action", "mcp_copy")}
      />
      <p>这个地址给程序用，在浏览器里打开只会看到 404 页面。</p>
    </div>
  );
}
