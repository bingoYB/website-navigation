import { notFound } from "next/navigation";
import { categories } from "@/data";
import { guides } from "@/data/guides";
import { categoryKeywords, type CategoryId } from "@/data/taxonomy";
import { articleLinks } from "@/data/content";
import { sticks } from "@/data/sticks";
import { RelatedTopics } from "@/components/content/lists";
import PageData from "@/components/PageData";
import NavItem from "@/components/navItem";
import Neighbours from "@/components/Neighbours";
import Vista from "@/components/Vista";
import { metadataFor } from "@/utils/seo";
import { groupAnchor } from "@/utils/groupAnchor";
import { displayName } from "@/utils/display";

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
  return metadataFor(
    title + "导航：" + categoryKeywords[id as CategoryId] + " · 仙人指路",
    description,
    "/nav/" + id,
  );
}

export default async function Page(props: Props) {
  const { id, sub, title, description } = await category(props);
  return (
    <div className="my-nav">
      <Vista cat={id} />
      <PageData
        path={"/nav/" + id}
        name={title + "导航"}
        description={description}
        parents={[{ name: "首页", path: "/" }]}
        entries={sub.map((group, index) => ({
          name: group.title,
          path: "/nav/" + id + "#" + groupAnchor(id, group, index),
          sites: group.item
            .filter((site) => !site.disabled)
            .map(({ name, url }) => ({ name: displayName(name), url })),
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
        verses={Object.fromEntries(
          sticks.flatMap(({ group, name, verse, source }, i) => {
            const [category, slug] = group.split("/");
            return category === id
              ? [[slug, { number: i + 1, name, verse, source }]]
              : [];
          }),
        )}
      />
      <RelatedTopics category={id} />
      <Neighbours current={id} />
    </div>
  );
}
