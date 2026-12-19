import { displayName } from "@/utils/display";
import { ArrowUpRight, Lightbulb } from "lucide-react";
import PageData from "@/components/PageData";
import SiteIcon from "@/components/SiteIcon";
import { Card } from "@/components/navItem";
import AdSlot from "@/components/AdSlot";
import Link from "next/link";
import { notFound } from "next/navigation";
import { guides } from "@/data/guides";
import { articleForGuide, articleLinks, staticParams } from "@/data/content";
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
  const { site, topic, tip, slug, question, answer, source, sourceTitle } =
    await guide(props);
  const name = displayName(site.name);
  const article = articleForGuide(slug);
  return (
    <div className="wrap detail">
      <PageData
        path={"/tools/" + slug}
        name={name}
        description={answer}
        parents={[
          { name: "首页", path: "/" },
          { name: "工具", path: "/nav/tools" },
        ]}
        tool={{ url: site.url, source }}
      />
      <nav aria-label="面包屑">
        <Link href="/">首页</Link> / <Link href="/nav/tools">工具</Link> /{" "}
        <span aria-current="page">{name}</span>
      </nav>
      <article className="guide">
        <div className="identity">
          <SiteIcon {...site} />
          <h1>{name}</h1>
        </div>
        <h2 id="question">{question}</h2>
        <p id="answer">{answer}</p>
        <a
          href={site.url}
          data-outbound=""
          target="_blank"
          rel="noopener noreferrer"
        >
          访问 {new URL(site.url).hostname}
          <ArrowUpRight size={17} />
        </a>
        <div className="tip">
          <h2>
            <Lightbulb size={19} />
            使用建议
          </h2>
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
            </a>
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
      <h2>相关工具</h2>
      <div className="grid">
        {guides
          .filter((item) => item.topic === topic && item.slug !== slug)
          .map((item) => (
            <Card
              key={item.slug}
              site={item.site}
              slug={item.slug}
              article={articleLinks[item.site.url]}
            />
          ))}
      </div>
    </div>
  );
}
