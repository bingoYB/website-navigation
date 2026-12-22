import { displayName } from "@/utils/display";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import PageData from "@/components/PageData";
import SiteIcon from "@/components/SiteIcon";
import { Emblem } from "@/components/Emblem";
import Pin from "@/components/Pin";
import Vista from "@/components/Vista";
import { Crumbs, Day } from "@/components/content/shared";
import AdSlot from "@/components/AdSlot";
import Link from "next/link";
import { notFound } from "next/navigation";
import { guides } from "@/data/guides";
import { articleForGuide, staticParams } from "@/data/content";
import { metadataFor } from "@/utils/seo";

export function generateStaticParams() {
  // Every guide's site may drop out of the catalog: see staticParams.
  return staticParams(guides);
}

type Props = { params: Promise<{ slug: string }> };
async function guide({ params }: Props) {
  const { slug } = await params;
  return guides.find((item) => item.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const { site, question, answer, slug } = await guide(props);
  return metadataFor(
    question + " | " + displayName(site.name) + " · 仙人指路",
    answer,
    "/tools/" + slug,
  );
}

export default async function Detail(props: Props) {
  const {
    site,
    topic,
    tip,
    slug,
    question,
    answer,
    source,
    sourceTitle,
    updated,
  } = await guide(props);
  const name = displayName(site.name);
  const article = articleForGuide(slug);
  const parents = [
    { name: "首页", path: "/" },
    { name: "工具", path: "/nav/tools" },
  ];
  // Same topic first, then the rest, so every guide leads on to others.
  const others = guides
    .filter((item) => item.slug !== slug)
    .sort((a, b) => Number(b.topic === topic) - Number(a.topic === topic))
    .slice(0, 6);
  return (
    <div className="wrap detail" data-cat="tools">
      <Vista cat="tools" />
      <PageData
        path={"/tools/" + slug}
        name={question}
        description={answer}
        parents={parents}
        tool={{ name, url: site.url, source, updated }}
      />
      <Crumbs parents={parents} current={question} />
      <article className="guide">
        <p className="identity">
          <SiteIcon {...site} />
          {name}
        </p>
        <h1 id="question">{question}</h1>
        <p id="answer">{answer}</p>
        <a
          href={site.url}
          data-outbound={name}
          target="_blank"
          rel="noopener noreferrer"
        >
          访问 {new URL(site.url).hostname}
          <ArrowUpRight size={17} />
        </a>
        <Pin site={site} labelled />
        <Emblem site={site} />
        <div className="tip">
          <b className="seal" aria-hidden="true">
            锦囊
          </b>
          <h2>使用建议</h2>
          <p>{tip}</p>
          <p className="source">
            官方资料 ·{" "}
            <a
              href={source}
              target="_blank"
              rel="noopener noreferrer"
              data-outbound=""
            >
              {sourceTitle}
              <ArrowUpRight size={14} />
            </a>{" "}
            · 更新于 <Day value={updated} />
          </p>
          {article && (
            <p className="guide-article">
              网站介绍 ·{" "}
              <Link href={"/articles/" + article.slug} prefetch={false}>
                {article.title}
              </Link>
            </p>
          )}
        </div>
      </article>
      <AdSlot id="guide-end" />
      {!!others.length && (
        <section className="asks" aria-labelledby="asks-heading">
          <h2 id="asks-heading">同类问题</h2>
          <ul>
            {others.map((item) => (
              <li key={item.slug}>
                <Link href={"/tools/" + item.slug} prefetch={false}>
                  <SiteIcon {...item.site} />
                  <span>
                    <strong>{item.question}</strong>
                    <small>
                      {item.topic} · {displayName(item.site.name)}
                    </small>
                  </span>
                  <ArrowRight size={17} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
