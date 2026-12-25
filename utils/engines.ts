import { assetPath } from "./assetPath";

export type Engine = {
  name: string;
  icon: string;
  /** The text to search for goes at the end. */
  searchUrl: string;
  /** An AI assistant: it takes a whole question instead of search words. */
  ai?: boolean;
  /** Of an assistant: the longest address that it safely takes. */
  maxUrl?: number;
};

export const searchEngines: Engine[] = [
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
  // 豆包 ignores a question in its address and DeepSeek asks for a login first.
  // Limits measured on 2026-12-25, signed out, with a margin: 秘塔 refused
  // 16,200 characters, ChatGPT took as many, Kimi hung up at 5,900. Kimi counts
  // the cookies too, so it takes less from people who are signed in.
  {
    name: "秘塔",
    icon: assetPath("/icons/metaso.cn.webp"),
    searchUrl: "https://metaso.cn/?q=",
    ai: true,
    maxUrl: 4000,
  },
  {
    name: "Kimi",
    icon: assetPath("/icons/kimi.com.webp"),
    // Signed out it only fills in the question.
    searchUrl:
      "https://www.kimi.com/_prefill_chat?send_immediately=true&prefill_prompt=",
    ai: true,
    maxUrl: 3600,
  },
  {
    name: "ChatGPT",
    icon: assetPath("/icons/chatgpt.com.webp"),
    searchUrl: "https://chatgpt.com/?q=",
    ai: true,
    maxUrl: 7000,
  },
];
export const engineKey = "search_engine";

export const assistants = searchEngines.filter(({ ai }) => ai);

/** What choosing the engine does: 百度搜索, 问秘塔, 问 Kimi. */
export const engineAction = ({ name, ai }: Engine) =>
  ai ? (/^\w/.test(name) ? "问 " : "问") + name : name + "搜索";
