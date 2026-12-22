import type { SolarTerm } from "../utils/almanac";

export type Poem = { lines: [string, string]; author: string; title: string };

/** One classical couplet per solar term, inscribed on the home page scene.
    New characters need a font rebuild, see scripts/subset-fonts.mjs. */
export const poems: Record<SolarTerm, Poem> = {
  立春: { lines: ["春风如贵客", "一到便繁华"], author: "袁枚", title: "春风" },
  雨水: {
    lines: ["好雨知时节", "当春乃发生"],
    author: "杜甫",
    title: "春夜喜雨",
  },
  惊蛰: {
    lines: ["微雨众卉新", "一雷惊蛰始"],
    author: "韦应物",
    title: "观田家",
  },
  春分: {
    lines: ["春色满园关不住", "一枝红杏出墙来"],
    author: "叶绍翁",
    title: "游园不值",
  },
  清明: {
    lines: ["梨花风起正清明", "游子寻春半出城"],
    author: "吴惟信",
    title: "苏堤清明即事",
  },
  谷雨: {
    lines: ["谷雨如丝复似尘", "煮瓶浮蜡正尝新"],
    author: "范成大",
    title: "晚春田园杂兴",
  },
  立夏: {
    lines: ["绿树阴浓夏日长", "楼台倒影入池塘"],
    author: "高骈",
    title: "山亭夏日",
  },
  小满: {
    lines: ["梅子金黄杏子肥", "麦花雪白菜花稀"],
    author: "范成大",
    title: "夏日田园杂兴",
  },
  芒种: { lines: ["时雨及芒种", "四野皆插秧"], author: "陆游", title: "时雨" },
  夏至: {
    lines: ["连雨不知春去", "一晴方觉夏深"],
    author: "范成大",
    title: "喜晴",
  },
  小暑: {
    lines: ["荷风送香气", "竹露滴清响"],
    author: "孟浩然",
    title: "夏日南亭怀辛大",
  },
  大暑: {
    lines: ["接天莲叶无穷碧", "映日荷花别样红"],
    author: "杨万里",
    title: "晓出净慈寺送林子方",
  },
  立秋: {
    lines: ["银烛秋光冷画屏", "轻罗小扇扑流萤"],
    author: "杜牧",
    title: "秋夕",
  },
  处暑: {
    lines: ["空山新雨后", "天气晚来秋"],
    author: "王维",
    title: "山居秋暝",
  },
  白露: {
    lines: ["露从今夜白", "月是故乡明"],
    author: "杜甫",
    title: "月夜忆舍弟",
  },
  秋分: {
    lines: ["海上生明月", "天涯共此时"],
    author: "张九龄",
    title: "望月怀远",
  },
  寒露: {
    lines: ["落霞与孤鹜齐飞", "秋水共长天一色"],
    author: "王勃",
    title: "滕王阁序",
  },
  霜降: {
    lines: ["停车坐爱枫林晚", "霜叶红于二月花"],
    author: "杜牧",
    title: "山行",
  },
  立冬: {
    lines: ["荷尽已无擎雨盖", "菊残犹有傲霜枝"],
    author: "苏轼",
    title: "赠刘景文",
  },
  小雪: {
    lines: ["晚来天欲雪", "能饮一杯无"],
    author: "白居易",
    title: "问刘十九",
  },
  大雪: {
    lines: ["孤舟蓑笠翁", "独钓寒江雪"],
    author: "柳宗元",
    title: "江雪",
  },
  冬至: {
    lines: ["天时人事日相催", "冬至阳生春又来"],
    author: "杜甫",
    title: "小至",
  },
  小寒: {
    lines: ["墙角数枝梅", "凌寒独自开"],
    author: "王安石",
    title: "梅花",
  },
  大寒: {
    lines: ["忽如一夜春风来", "千树万树梨花开"],
    author: "岑参",
    title: "白雪歌送武判官归京",
  },
};
