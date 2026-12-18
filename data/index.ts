import film from "./film.json";
import life from "./life.json";
import tools from "./tools.json";
import study from "./study.json";
import { groupsSchema } from "./schema";
import { createSearch } from "../utils/search";

const rawData = [
  {
    title: "首页",
    icon: "icon-shouye",
    id: "home",
    sub: [],
  },
  {
    title: "学习",
    icon: "icon-xuexizhongxin",
    id: "study",
    description:
      "学习前端开发可以从 JavaScript 教程和练习题入手。查浏览器兼容性可用 Can I use，找图标和配色可浏览设计分组。",
    sub: study,
  },
  {
    title: "生活",
    icon: "icon-tubiaozhizuomobanyihuifu-",
    id: "life",
    description:
      "生活导航汇集新闻、财经、购物和日常服务。看热点可用今日热榜，查菜谱可用下厨房，查包裹可用快递查询。",
    sub: life,
  },
  {
    title: "影视",
    icon: "icon-dianying",
    id: "films",
    description:
      "影视导航按综合视频、动漫和海外剧集等类型整理入口。找观影片单可查看 MVCAT，浏览视频和动画可从 B站开始。",
    sub: film,
  },
  {
    title: "工具",
    icon: "icon-tool",
    id: "tools",
    description:
      "工具导航收录文档转换、图片处理和开发工具。提取论文公式可用 Doc2X，编辑 PSD 可用 Photopea，制作代码图片可用 Carbon。",
    sub: tools,
  },
];

export const navData = rawData.map((tab) => ({
  ...tab,
  sub: groupsSchema.parse(tab.sub),
}));
export const categories = navData.filter((tab) => tab.id !== "home");
export const menu = navData.map(({ id, title, icon, sub }) => ({
  id,
  title,
  icon,
  sub: sub.map((group) => group.title),
}));
export const sites = categories.flatMap((tab) =>
  tab.sub.flatMap((group) => group.item),
);
const webData = { navData, search: createSearch(sites) };
export default webData;
