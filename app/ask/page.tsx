import Ask from "@/components/Ask";
import PageData from "@/components/PageData";
import { presentable } from "@/components/SiteIcon";
import Vista from "@/components/Vista";
import { Crumbs, FaqSection, faqPart } from "@/components/content/shared";
import { categories } from "@/data";
import { sticks } from "@/data/sticks";
import { numeral } from "@/utils/numeral";
import { metadataFor, origin } from "@/utils/seo";
import { shareImage } from "@/utils/share";
import "@/styles/ask.css";

const name = "问路签";
const count = numeral(sticks.length);
const description = `摇一支问路签，得一句古诗文、仙人的一句闲话，还有一个可以去的网站。${count}支签对应站内${count}个分组，签上不写吉凶，只管指路。`;

export const metadata = metadataFor(
  "问路签：抽一句古诗文，去一个好网站 · 仙人指路",
  description,
  "/ask",
  { image: shareImage("ask", name) },
);

const parents = [{ name: "首页", path: "/" }];
const questions = [
  {
    q: "问路签是算命吗？",
    a: "不是。签上没有吉凶，也不预测什么，只有一句古诗文、一句闲话和一个去处，图个有趣。",
  },
  {
    q: "签文从哪里来？",
    a: "诗句都是古诗文原句，每支签都写明出处。「宜」和「仙人说」是仙人指路写的。",
  },
  {
    q: "去处是怎么选的？",
    a: "每支签对应站内一个分组，网站从这个分组里选，每天换一个。不合适可以点「换个去处」，也可以打开整个分组自己挑。",
  },
  {
    q: "一天能抽几次？",
    a: "不限次数。当天最后抽到的那支会留在你的浏览器里，回来还能看到，第二天重新开始。",
  },
];

export default function AskPage() {
  return (
    <div className="wrap detail content-page">
      <Vista />
      <PageData
        path="/ask"
        name={name}
        description={description}
        parents={parents}
        type="WebPage"
        entity={{
          "@type": "ItemList",
          numberOfItems: sticks.length,
          itemListElement: sticks.map(({ verse, source }, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: origin + "/ask#" + (i + 1),
            item: { "@type": "Quotation", text: verse, citation: source },
          })),
        }}
        extra={{ hasPart: faqPart(origin + "/ask", questions) }}
      />
      <Crumbs parents={parents} current={name} />
      <header className="masthead">
        <div className="masthead-title">
          <h1>{name}</h1>
        </div>
        <p className="masthead-text">{description}</p>
      </header>
      <Ask
        ways={categories.map(({ id, title, sub }) => ({
          id,
          title,
          sub: sub.map((group) => ({
            title: group.title,
            slug: group.slug,
            item: group.item
              .filter((site) => !site.disabled && presentable(site))
              .map(({ name, url, desc }) => ({ name, url, desc })),
          })),
        }))}
      />
      <FaqSection items={questions} />
    </div>
  );
}
