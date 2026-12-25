"use client";
import { Download, Link2, Share2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { sticks } from "@/data/sticks";
import { drawPicture, paperStyle } from "@/utils/stickPicture";
import { stickTitle } from "@/utils/sticks";

/** The stick as a picture, to save or to send on. */
export default function StickPicture({
  number,
  slip,
  close,
}: {
  number: number;
  /** The paper on the page, for its colours and fonts. */
  slip: Element;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [src, setSrc] = useState("");
  const [file, setFile] = useState<File>();
  const [note, setNote] = useState("");
  const { verse, source } = sticks[number - 1];
  const name = "问路签-" + stickTitle(number) + ".jpg";
  const link = location.origin + location.pathname + "?ref=qian#" + number;

  useEffect(() => ref.current?.showModal(), []);
  useEffect(() => {
    let open = true;
    drawPicture(number, paperStyle(slip))
      .then((canvas) => {
        if (!open) return;
        // A data address: some in-app browsers cannot save a blob.
        setSrc(canvas.toDataURL("image/jpeg", 0.92));
        canvas.toBlob(
          (blob) => {
            if (!open || !blob) return;
            const picture = new File([blob], name, { type: blob.type });
            if (navigator.canShare?.({ files: [picture] })) setFile(picture);
          },
          "image/jpeg",
          0.92,
        );
      })
      .catch(() => open && setNote("图片没有画成，请关掉重试"));
    return () => {
      open = false;
    };
  }, [number, slip, name]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setNote("链接已复制");
    } catch {
      setNote("没能自动复制，链接是 " + link);
    }
  };
  const share = () =>
    navigator
      .share({ files: [file], title: "问路签", text: verse + source })
      // Closing the share sheet is not an error.
      .catch(() => {});
  return (
    <dialog
      ref={ref}
      className="stick-picture"
      aria-labelledby="picture-title"
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) ref.current?.close();
      }}
    >
      <div className="dialog-body">
        <div className="section-head">
          <h2 id="picture-title">{stickTitle(number)}</h2>
          <button
            type="button"
            className="icon"
            aria-label="关闭"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </div>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={verse + source} width={1080} height={1440} />
        ) : (
          <div className="picture-blank" />
        )}
        <div className="picture-actions">
          <a className="primary" href={src || undefined} download={name}>
            <Download size={16} />
            下载图片
          </a>
          {file && (
            <button type="button" className="outline" onClick={share}>
              <Share2 size={16} />
              分享
            </button>
          )}
          <button type="button" className="outline" onClick={copy}>
            <Link2 size={16} />
            复制链接
          </button>
        </div>
        <p role="status">{note || "手机上长按图片也可以保存。"}</p>
      </div>
    </dialog>
  );
}
