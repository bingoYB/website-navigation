import { metadataFor } from "@/utils/seo";
import { categories, often, sites } from "@/data";
import { guides } from "@/data/guides";
import { sticks } from "@/data/sticks";
import Search from "@/components/Search";
import Scene from "@/components/Scene";
import Dashboard from "@/components/Dashboard";
import Directory from "@/components/Directory";
import { HomeContent } from "@/components/content/lists";
import AdSlot from "@/components/AdSlot";
import DailySite from "@/components/DailySite";

import Link from "next/link";
import PageData from "@/components/PageData";
import { displayName } from "@/utils/display";

const description =
  "仙人指路是一个中文网址导航，收录工具、开发、设计、知识、资讯、生活和娱乐七类实用网站。你可以按分类查找，也可以按任务选工具，查看操作步骤和官方说明。";
export const metadata = metadataFor(
  "仙人指路 · 实用网址导航",
  description,
  "/",
);

export default function Home() {
  const catalog = [...sites, ...often.flatMap((g) => g.item)];
  // One object for both readers, so that the page carries it once.
  const directory = categories.map(({ id, title, sub }) => ({
    id,
    title,
    sub,
  }));
  return (
    <>
      <div className="stage">
        <section className="hero">
          <h1 className="sr-only">仙人指路 · 实用网址导航</h1>
          <Scene />
          <Search sites={catalog} />
        </section>
        <div className="dock-row">
          <Dashboard
            catalog={catalog}
            categories={categories.map(({ id, title }) => ({ id, title }))}
          />
          <AdSlot
            id="home-hero"
            fallback={
              <DailySite
                categories={directory}
                verses={Object.fromEntries(
                  sticks.map(({ group, name }) => [group, name]),
                )}
              />
            }
          />
        </div>
      </div>
      <Directory
        categories={directory}
        links={Object.fromEntries(guides.map((g) => [g.site.url, g.slug]))}
      />
      <AdSlot id="home-mid" />
      <section className="wrap tasks" aria-labelledby="task-heading">
        <h2 id="task-heading">按任务找工具</h2>
        <p>{description}</p>
        <div className="task-groups">
          {[...new Set(guides.map((g) => g.topic))].map((topic) => (
            <div key={topic}>
              <h3>{topic}</h3>
              {guides
                .filter((g) => g.topic === topic)
                .map((g) => (
                  <Link key={g.slug} prefetch={false} href={"/tools/" + g.slug}>
                    {g.question}
                    <span>{displayName(g.site.name)}</span>
                  </Link>
                ))}
            </div>
          ))}
        </div>
      </section>
      <HomeContent />
      <PageData
        path="/"
        name="仙人指路 · 实用网址导航"
        description={description}
        entries={guides.map((g) => ({
          name: g.question,
          path: "/tools/" + g.slug,
        }))}
      />
    </>
  );
}
