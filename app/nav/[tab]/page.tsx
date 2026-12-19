import { notFound } from "next/navigation";
import { categories } from "@/data";
import { guides } from "@/data/guides";
import { articleLinks } from "@/data/content";
import { RelatedTopics } from "@/components/content/lists";
import PageData from "@/components/PageData";
import NavItem from "@/components/navItem";
import { metadataFor } from "@/utils/seo";
import { groupAnchor } from "@/utils/groupAnchor";

export function generateStaticParams() {
  return categories.map(({ id }) => ({ tab: id }));
}

type Props = { params: Promise<{ tab: string }> };
async function category({ params }: Props) {
  const { tab } = await params;
  return categories.find((item) => item.id === tab) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const { title, description, id } = await category(props);
  return metadataFor(title + "导航 · 仙人指路", description, "/nav/" + id);
}

export default async function Page(props: Props) {
  const { id, sub, title, description } = await category(props);
  return (
    <div className="my-nav">
      <PageData
        path={"/nav/" + id}
        name={title + "导航"}
        description={description}
        parents={[{ name: "首页", path: "/" }]}
        entries={sub.map((group, index) => ({
          name: group.title,
          path: "/nav/" + id + "#" + groupAnchor(id, group, index),
        }))}
      />
      <NavItem
        description={description}
        tab={id}
        title={title}
        data={sub}
        links={Object.fromEntries(guides.map((g) => [g.site.url, g.slug]))}
        pages={categories.map((item) => item.id)}
        articles={articleLinks}
      />
      <RelatedTopics category={id} />
    </div>
  );
}
