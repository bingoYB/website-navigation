import type { Metadata } from "next";
import Lost from "@/components/Lost";
import Vista from "@/components/Vista";

export const metadata: Metadata = { title: "页面不存在 · 仙人指路" };

// 贾岛《寻隐者不遇》: asking for a hermit's whereabouts and being told that he
// is somewhere in these mountains, deep in the clouds.
export default function NotFound() {
  return (
    <div className="wrap lost">
      <Vista />
      <figure className="colophon" aria-hidden="true">
        <blockquote>
          <p>只在此山中</p>
          <p>云深不知处</p>
        </blockquote>
        <figcaption>
          <span>贾岛</span>
          <b className="seal">寻隐者不遇</b>
        </figcaption>
      </figure>
      <p className="lost-code">404</p>
      <h1>云深不知处</h1>
      <p>这个页面不存在，或者已经搬走了。</p>
      <Lost />
    </div>
  );
}
