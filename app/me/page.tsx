import type { Metadata } from "next";
import { categories, often, sites } from "@/data";
import PersonalSpace from "@/components/PersonalSpace";
import Vista from "@/components/Vista";

// Personal page: the shell is static and favorites load in the browser, from
// localStorage or the signed-in account. Not for search engines or the sitemap.
export const metadata: Metadata = {
  title: "我的收藏 · 仙人指路",
  description: "管理你在仙人指路收藏的网站",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div className="wrap me">
      <Vista />
      <header className="masthead">
        <div className="masthead-title">
          <h1>我的收藏</h1>
        </div>
      </header>
      <PersonalSpace
        catalog={[...sites, ...often.flatMap((group) => group.item)]}
        categories={categories.map(({ id, title }) => ({ id, title }))}
      />
    </div>
  );
}
