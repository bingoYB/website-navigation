import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageData from "@/components/PageData";
import PlaceSketch from "@/components/PlaceSketch";
import PromoteMail from "@/components/PromoteMail";
import Vista from "@/components/Vista";
import Toc from "@/components/content/Toc";
import { Crumbs, FaqSection, faqPart } from "@/components/content/shared";
import { contactEmail } from "@/data/links";
import { offerDays, offers, questions, refused } from "@/data/offers";
import { promotion } from "@/data/promotion";
import { metadataFor, origin } from "@/utils/seo";

const name = "推广合作";
const description =
  "在仙人指路推广你的网站或产品：首屏画框、分类推广卡片和页脚文字链三种位置，按周计价，旁边都有广告标记。";

export const metadata: Metadata = promotion
  ? metadataFor(name + "：位置、价格和素材要求 · 仙人指路", description, "/promote")
  : {};

const contents = [
  { id: "places", text: "位置和价格" },
  { id: "refused", text: "不接的内容" },
  { id: "how", text: "怎么开始" },
  { id: "faq-heading", text: "常见问题" },
];
const parents = [{ name: "首页", path: "/" }];

export default function Promote() {
  if (!promotion) notFound();
  const { prices, audience } = promotion;
  return (
    <div className="wrap detail content-page">
      <Vista />
      <PageData
        path="/promote"
        name={name}
        description={description}
        parents={parents}
        type="WebPage"
        entity={{
          "@type": "OfferCatalog",
          name,
          itemListElement: offers.map((offer) => ({
            "@type": "Offer",
            name: offer.name,
            description: offer.where,
            price: prices[offer.slot],
            priceCurrency: "CNY",
          })),
        }}
        extra={{ hasPart: faqPart(origin + "/promote", questions) }}
      />
      <Crumbs parents={parents} current={name} />
      <header className="masthead">
        <div className="masthead-title">
          <h1>{name}</h1>
        </div>
        <p className="masthead-text">{description}</p>
        <p className="facts">
          <span>
            {audience.period}有 <b>{audience.visitors}</b> 位访客
          </span>
        </p>
      </header>
      <div className="leaf">
        <aside className="leaf-margin">
          <Toc items={contents} />
        </aside>
        <div className="leaf-body">
          <div className="content-body">
            <h2 id="places">位置和价格</h2>
            <p>
              下面是一个位置 {offerDays}{" "}
              天的价格，可以连续投放。每个推广旁边都会标明「广告」或「推广」。
            </p>
            <ul className="offers">
              {offers.map((offer) => (
                <li key={offer.slot}>
                  <PlaceSketch slot={offer.slot} />
                  <h3>{offer.name}</h3>
                  <p className="price">
                    <b>¥{prices[offer.slot]}</b> / {offerDays} 天
                  </p>
                  <p>
                    {offer.where}
                    {offer.seats > 1
                      ? `同一时间最多 ${offer.seats} 个。`
                      : "同一时间只放 1 个。"}
                  </p>
                  <p className="material">素材：{offer.material}</p>
                </li>
              ))}
            </ul>

            <h2 id="refused">不接的内容</h2>
            <p>和收录一样，网站要合法、能正常打开。下面这些不接：</p>
            <ul>
              {refused.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <h2 id="how">怎么开始</h2>
            <ol className="steps">
              <li>
                <strong>写信</strong>
                <span>写明网址、想放的位置和开始日期，附上素材。</span>
              </li>
              <li>
                <strong>确认</strong>
                <span>站长看过网站后回信，确定日期和付款方式。</span>
              </li>
              <li>
                <strong>上线</strong>
                <span>按约定的日期自动开始和结束。</span>
              </li>
            </ol>
            <PromoteMail
              address={contactEmail}
              places={offers.map((offer) => offer.name)}
            />
          </div>
          <FaqSection items={questions} />
        </div>
      </div>
    </div>
  );
}
