"use client";
import CopyField from "./CopyField";
import { track } from "@/utils/events";

const subject = "仙人指路推广合作";

/** Where to write, with a mail that already asks for what we need to know. */
export default function PromoteMail({
  address,
  places,
}: {
  address: string;
  places: string[];
}) {
  const body = [
    "网址：",
    `位置（${places.join(" / ")}）：`,
    "开始日期：",
    "投放几周：",
    "标题：",
    "说明：",
    "（首屏画框请附上图片）",
  ].join("\r\n");
  const write = () => track("action", "promote_mail");
  return (
    <div className="copy-box">
      <CopyField value={address} noun="邮箱" onCopy={write} />
      <p>
        也可以<a
          href={`mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
          onClick={write}
        >
          打开邮件应用
        </a>
        ，里面已经列好要填的内容。
      </p>
    </div>
  );
}
