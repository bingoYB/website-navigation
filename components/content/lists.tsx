import Link from "next/link";
import { ArrowRight, Layers, Newspaper } from "lucide-react";
import SiteIcon from "@/components/SiteIcon";
import {
  articles,
  topics,
  topicSiteCount,
  topicsFor,
  type Article,
  type Topic,
} from "@/data/content";
import { Day } from "./shared";
import "@/styles/content.css";

export function TopicList({ items }: { items: Topic[] }) {
  return (
    <ul className="content-list">
      {items.map((topic) => (
        <li key={topic.slug}>
          <Link
            className="content-card"
            href={"/topics/" + topic.slug}
            prefetch={false}
          >
            <strong>{topic.title}</strong>
            <span>{topic.description}</span>
            <small>
              {topicSiteCount(topic)} 个网站 · 更新于{" "}
              <Day value={topic.updated} />
            </small>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ArticleList({ items }: { items: Article[] }) {
  return (
    <ul className="content-list">
      {items.map((article) => (
        <li key={article.slug}>
          <Link
            className="content-card with-icon"
            href={"/articles/" + article.slug}
            prefetch={false}
          >
            <strong>{article.title}</strong>
            <span>{article.description}</span>
            <small>
              更新于 <Day value={article.updated} />
            </small>
            <SiteIcon {...article.site} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Home page block: a few topics and the latest articles, as static links. */
export function HomeContent() {
  if (!topics.length && !articles.length) return null;
  return (
    <section className="wrap content-home" aria-labelledby="content-heading">
      <div className="section-head">
        <h2 id="content-heading">
          <Layers />
          专题与文章
        </h2>
        <Link className="more" href="/topics" prefetch={false}>
          全部专题
          <ArrowRight size={15} />
        </Link>
      </div>
      <TopicList items={topics.slice(0, 4)} />
      {!!articles.length && (
        <div className="content-latest">
          <h3>
            <Newspaper size={17} />
            最新文章
          </h3>
          {articles.slice(0, 5).map((article) => (
            <Link
              key={article.slug}
              href={"/articles/" + article.slug}
              prefetch={false}
            >
              {article.title}
              <Day value={article.updated} />
            </Link>
          ))}
          <Link className="more" href="/articles" prefetch={false}>
            全部文章
            <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </section>
  );
}

/** Category page block, rendered only when topics share the category. */
export function RelatedTopics({ category }: { category: string }) {
  const items = topicsFor(category);
  if (!items.length) return null;
  return (
    <section className="wrap content-related" aria-labelledby="related-topics">
      <h2 id="related-topics">
        <Layers />
        相关专题
      </h2>
      <TopicList items={items} />
    </section>
  );
}
