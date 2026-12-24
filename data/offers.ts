import { placements } from "./placements";
import type { OfferSlot } from "./promotion";

// What /promote says about the places for sale and the terms. Paid creatives
// go into data/ads.json.

/** Days one price covers. */
export const offerDays = 7;

export type Offer = {
  slot: OfferSlot;
  name: string;
  /** How many are sold for the same days. */
  seats: number;
  where: string;
  /** What the advertiser sends. */
  material: string;
};

const title = (slot: OfferSlot) =>
  `标题不超过 ${placements[slot].limits.title} 字`;
const both = (slot: OfferSlot) =>
  `${title(slot)}，说明不超过 ${placements[slot].limits.desc} 字`;

export const offers: Offer[] = [
  {
    slot: "home-hero",
    name: "首屏画框",
    seats: 1,
    where: "首页第一屏，在常用网站旁边；手机上排在常用网站下面。",
    material: `一张 1024×1024 的图片，主体放在中间；${both("home-hero")}。`,
  },
  {
    slot: "category-top",
    name: "分类推广卡片",
    // Four fit the slot, but wide screens show three in a row.
    seats: 3,
    where: "每个分类页的顶部，外观和网站卡片一致。",
    material: `${both("category-top")}；图标可以不给，默认用你网站的图标。`,
  },
  {
    slot: "footer-text",
    name: "页脚文字链",
    seats: 1,
    where: "每个页面的页脚，「我的收藏」除外。",
    material: `${title("footer-text")}。`,
  },
];

export const refused = [
  "博彩、成人内容",
  "翻墙服务、盗版影视",
  "返利、账号和卡密交易",
  "医疗、药品、理财等需要资质的行业",
];

export const questions = [
  {
    q: "付费可以加快收录，或者排到前面吗？",
    a: "不可以。收录不收费，按同一个标准审核。推广只出现在上面三个位置，不影响网站的排序和搜索结果。",
  },
  {
    q: "推广链接会传递搜索权重吗？",
    a: "不会。链接带有 sponsored 和 nofollow 标记，这是 Google 等搜索引擎对付费链接的要求。",
  },
  {
    q: "能看到哪些效果数据？",
    a: "投放结束后来信，可以拿到这个位置的展示和点击总数；几个推广共用一个位置时，数字是合计。想单独统计，可以在网址里带上自己的统计参数。装了广告拦截插件的访客可能看不到推广，也不会算进展示。",
  },
  {
    q: "访客数是怎么算的？",
    a: "按浏览器去重，同一个浏览器一个月只算一次。自动程序不计入，开启 DNT 或 GPC 的浏览器也不计入。本站不追踪访客，所以没有性别、年龄这类数据。",
  },
];
