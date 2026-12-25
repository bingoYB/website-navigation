import { repoUrl } from "@/utils/config";

export type FriendLink = {
  name: string;
  /** A few words beside the name in the footer. */
  note: string;
  /** One sentence for the about page. */
  desc: string;
  url: string;
};

/** 友情链接, shown in the footer of every page and on /about. */
export const friends: FriendLink[] = [
  {
    name: "HamHome",
    note: "AI 书签插件",
    desc: "开源的浏览器收藏插件：剪藏网页、文字和图片，自动分类和摘要，用语义搜索找回收藏。支持 Chrome、Edge 和 Firefox。",
    url: "https://bingoyb.github.io/ham_home/",
  },
  {
    name: "Bingo 有影子",
    note: "站长的个人博客",
    desc: "站长的个人博客：日记、不定期周刊、技术笔记和技术标准译注，每篇都标明有几成是活人写的。",
    url: "https://blog.imbingo.top/",
  },
  {
    name: "桌面日历时钟",
    note: "全屏时钟与天气",
    desc: "把闲置的屏幕变成时钟，时间、天气和日历放在一页。",
    url: "https://desktop-datetime.imbingo.top/",
  },
  {
    name: "TomaFlow",
    note: "番茄钟",
    desc: "打开网页就能用的番茄钟，也可以安装成应用。",
    url: "https://tomaflow.imbingo.top/",
  },
];

export const issuesUrl = repoUrl + "/issues/new";
/** For business enquiries, shown on /about. */
export const contactEmail = "binhdu@foxmail.com";
export const authorUrl = "https://github.com/bingoYB";
/** Year of the first commit. */
export const since = 2019;
