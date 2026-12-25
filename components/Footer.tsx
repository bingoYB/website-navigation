"use client";
import IntentLink from "./IntentLink";
import { ArrowUpRight, Send } from "lucide-react";
import { authorUrl, friends, issuesUrl, since } from "@/data/links";
import { promotion } from "@/data/promotion";
import { repoUrl } from "@/utils/config";
import AdSlot from "./AdSlot";
import Brand from "./Brand";
import { openPalette } from "./PaletteHost";
import { GithubMark } from "./SiteIcon";
import { openSubmit } from "./SubmitHost";

function Column({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <nav className={"foot-column foot-" + id} aria-labelledby={"foot-" + id}>
      <p id={"foot-" + id}>{title}</p>
      <ul>{children}</ul>
    </nav>
  );
}

function Outside({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noopener">
      {children}
    </a>
  );
}

/** End of every page: where else to go, who made this, and friends. */
export default function Footer({
  menu,
}: {
  menu: { id: string; title: string }[];
}) {
  return (
    <footer className="wrap">
      <div className="foot-main">
        <div className="foot-brand">
          <Brand />
          <p>把实用的网站按用途收成七卷，想做什么，翻到那一卷就能找到。</p>
          <div className="foot-actions">
            <button type="button" className="outline" onClick={openSubmit}>
              <Send size={15} />
              推荐网站
            </button>
            <a
              className="outline"
              href={repoUrl}
              target="_blank"
              rel="noopener"
            >
              <GithubMark />
              GitHub
            </a>
          </div>
        </div>
        <Column id="volumes" title="分类">
          {menu
            .filter(({ id }) => id !== "home")
            .map(({ id, title }) => (
              <li key={id}>
                <IntentLink href={"/nav/" + id}>{title}</IntentLink>
              </li>
            ))}
        </Column>
        <Column id="inside" title="站内">
          <li>
            <IntentLink href="/ask">问路签</IntentLink>
          </li>
          <li>
            <IntentLink href="/topics">专题</IntentLink>
          </li>
          <li>
            <IntentLink href="/articles">文章</IntentLink>
          </li>
          <li>
            <IntentLink href="/me">我的收藏</IntentLink>
          </li>
          <li>
            <IntentLink href="/start">设为起始页</IntentLink>
          </li>
          <li>
            <IntentLink href="/ai">在 AI 里用</IntentLink>
          </li>
          <li>
            <button type="button" onClick={openPalette}>
              快速查找
            </button>
          </li>
        </Column>
        <Column id="about" title="关于">
          <li>
            <IntentLink href="/about">关于本站</IntentLink>
          </li>
          <li>
            <IntentLink href="/about#listing">怎么收录</IntentLink>
          </li>
          <li>
            <IntentLink href="/about#privacy">隐私说明</IntentLink>
          </li>
          {promotion && (
            <li>
              <IntentLink href="/promote">推广合作</IntentLink>
            </li>
          )}
          <li>
            <Outside href={issuesUrl}>反馈问题</Outside>
          </li>
        </Column>
        <Column id="friends" title="友情链接">
          {friends.map(({ name, note, url }) => (
            <li key={url}>
              <Outside href={url}>
                {name}
                <small>{note}</small>
                <ArrowUpRight size={13} />
              </Outside>
            </li>
          ))}
        </Column>
      </div>
      <div className="foot-end">
        <p>
          仙人指路 · 始于 {since} 年 · 由{" "}
          <Outside href={authorUrl}>BingoYB</Outside> 维护
        </p>
        <AdSlot id="footer-text" />
        <p>收录网站的名称、图标和商标归各自所有者。</p>
      </div>
    </footer>
  );
}
