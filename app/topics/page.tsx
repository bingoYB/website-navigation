import PageData from "@/components/PageData";
import Vista from "@/components/Vista";
import { TopicList } from "@/components/content/lists";
import { Crumbs } from "@/components/content/shared";
import { topicSiteCount, topics } from "@/data/content";
import { metadataFor } from "@/utils/seo";

const name = "网站专题";
const description =
  "专题围绕一个具体场景整理一组网站，比如在线 PDF 转换、前端文档速查。每个专题先给出快速结论，再按用途分组说明每个网站适合什么场景、有哪些限制，并标注更新日期。";

export const metadata = metadataFor(
  name + " · 仙人指路",
  description,
  "/topics",
);

export default function Topics() {
  return (
    <div className="wrap detail content-page">
      <Vista />
      <PageData
        path="/topics"
        name={name}
        description={description}
        parents={[{ name: "首页", path: "/" }]}
        entries={topics.map((topic) => ({
          name: topic.title,
          path: "/topics/" + topic.slug,
        }))}
      />
      <Crumbs parents={[{ name: "首页", path: "/" }]} current={name} />
      <header className="masthead">
        <div className="masthead-title">
          <h1>{name}</h1>
        </div>
        <p className="masthead-text">{description}</p>
        {!!topics.length && (
          <p className="facts">
            <span>
              <b>{topics.length}</b> 个专题
            </span>
            <span>
              <b>
                {topics.reduce((sum, topic) => sum + topicSiteCount(topic), 0)}
              </b>{" "}
              个网站
            </span>
          </p>
        )}
      </header>
      {topics.length ? (
        <TopicList items={topics} />
      ) : (
        <p className="content-empty">专题正在整理中。</p>
      )}
    </div>
  );
}
