import { assetPath } from "./assetPath";

export const searchEngines = [
  {
    name: "百度",
    icon: assetPath("/img/scbaidu.png"),
    searchUrl: "https://www.baidu.com/s?wd=",
  },
  {
    name: "必应",
    icon: assetPath("/img/scbing.png"),
    searchUrl: "https://cn.bing.com/search?q=",
  },
  {
    name: "Google",
    icon: assetPath("/img/scgoogle.png"),
    searchUrl: "https://www.google.com/search?q=",
  },
  {
    name: "GitHub",
    icon: assetPath("/icons/github.com.webp"),
    searchUrl: "https://github.com/search?q=",
  },
  {
    name: "知乎",
    icon: assetPath("/icons/zhihu.com.webp"),
    searchUrl: "https://www.zhihu.com/search?type=content&q=",
  },
  {
    name: "哔哩哔哩",
    icon: assetPath("/icons/bilibili.com.webp"),
    searchUrl: "https://search.bilibili.com/all?keyword=",
  },
];
export const engineKey = "search_engine";
