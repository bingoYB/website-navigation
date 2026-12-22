import PageData from "@/components/PageData";
import Vista from "@/components/Vista";
import { ArticleList } from "@/components/content/lists";
import { Crumbs } from "@/components/content/shared";
import { articles } from "@/data/content";
import { metadataFor } from "@/utils/seo";

const name = "网站介绍";
const description =
  "逐个介绍实用网站：它是什么、适合谁、怎么用、有哪些限制，以及还有哪些同类网站可以选择。文中提到的功能和限制都附有官方资料链接，方便你自己核实。";

export const metadata = metadataFor(
  name + " · 仙人指路",
  description,
  "/articles",
);

export default function Articles() {
  return (
    <div className="wrap detail content-page">
      <Vista />
      <PageData
        path="/articles"
        name={name}
        description={description}
        parents={[{ name: "首页", path: "/" }]}
        entries={articles.map((article) => ({
          name: article.title,
          path: "/articles/" + article.slug,
        }))}
      />
      <Crumbs parents={[{ name: "首页", path: "/" }]} current={name} />
      <header className="masthead">
        <div className="masthead-title">
          <h1>{name}</h1>
        </div>
        <p className="masthead-text">{description}</p>
        {!!articles.length && (
          <p className="facts">
            <span>
              <b>{articles.length}</b> 篇介绍
            </span>
          </p>
        )}
      </header>
      {articles.length ? (
        <ArticleList items={articles} />
      ) : (
        <p className="content-empty">文章正在整理中。</p>
      )}
    </div>
  );
}
