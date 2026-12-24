import type { Browser } from "@/utils/browser";

export type StartGuide = {
  id: Browser;
  title: string;
  steps: string[];
  /** What else the browser can do, or what it cannot. */
  note?: string;
  source: { title: string; url: string };
};

// Menu names follow the browsers' own Chinese help pages, linked as sources;
// Firefox's come from its Chinese language pack. Check them there before
// changing a step.
export const startGuides: StartGuide[] = [
  {
    id: "chrome",
    title: "Chrome（电脑）",
    steps: [
      "点右上角的「更多」（三个点），打开「设置」。",
      "在左侧选「启动时」，再选「打开特定网页或一组网页」。",
      "点「添加新网页」，粘贴网址，点「添加」。",
    ],
    note: "想要一个随时能点的主页按钮：在「设置」的「外观」里打开「显示“主页”按钮」，下面选自定义网址并粘贴。",
    source: {
      title: "Chrome 帮助：设置首页和启动页",
      url: "https://support.google.com/chrome/answer/95314?hl=zh-Hans",
    },
  },
  {
    id: "edge",
    title: "Edge（电脑）",
    steps: [
      "点右上角的「设置和更多」（三个点），打开「设置」。",
      "在左侧选「开始、主页和新选项卡页」。",
      "在「启动时」下面选「打开自定义网站」，添加网址。",
    ],
    source: {
      title: "Microsoft 支持：更改 Microsoft Edge 浏览器主页",
      url: "https://support.microsoft.com/zh-cn/microsoft-edge/%E6%9B%B4%E6%94%B9-microsoft-edge-%E6%B5%8F%E8%A7%88%E5%99%A8%E4%B8%BB%E9%A1%B5-a531e1b8-ed54-d057-0262-cc5983a065c6",
    },
  },
  {
    id: "firefox",
    title: "Firefox（电脑）",
    steps: [
      "打开菜单里的「设置」，在左侧选「主页」（新版本叫「主页与启动」）。",
      "把「主页和新窗口」改成「自定义网址…」；新版本里点「选择特定网站」。",
      "粘贴网址。以后打开新窗口或点主页按钮，都会来到这里。",
    ],
    source: {
      title: "Firefox 帮助：如何设置主页",
      url: "https://support.mozilla.org/zh-CN/kb/how-to-set-the-home-page",
    },
  },
  {
    id: "safari",
    title: "Safari（Mac）",
    steps: [
      "先打开仙人指路，再从菜单栏选「Safari 浏览器」→「设置」，点「通用」。",
      "在「主页」一栏点「设定为当前页面」，或者直接粘贴网址。",
      "把「新建窗口时打开」改成「主页」。",
    ],
    note: "把「新建标签页时打开」也改成「主页」，每个新标签页就都是仙人指路。",
    source: {
      title: "Safari 使用手册：更改主页",
      url: "https://support.apple.com/zh-cn/guide/safari/ibrw1020/mac",
    },
  },
  {
    id: "iphone",
    title: "iPhone（Safari）",
    steps: [
      "用 Safari 打开仙人指路，点「共享」；没看到就先点地址栏旁的菜单按钮。",
      "往下滑，点「添加到主屏幕」。没有这一项时，到列表底部的「编辑操作」里添加。",
      "点「添加」，主屏幕上会出现仙人指路的图标。",
    ],
    note: "想和 Safari 共用同一份收藏，添加时关掉「作为网页 App 打开」。打开它会像 App 一样单独运行，收藏也单独保存，登录后才会同步。",
    source: {
      title: "iPhone 使用手册：将网站图标添加到主屏幕",
      url: "https://support.apple.com/zh-cn/guide/iphone/iph42ab2f3a7/ios",
    },
  },
  {
    id: "android",
    title: "安卓手机（Chrome）",
    steps: [
      "用 Chrome 打开仙人指路，点地址栏右边的「更多」（三个点）。",
      "点「安装并创建快捷方式」，再点「安装」。",
      "按屏幕上的提示完成，桌面上会出现仙人指路的图标。",
    ],
    source: {
      title: "Chrome 帮助：使用 Web 应用",
      url: "https://support.google.com/chrome/answer/9658361?hl=zh-Hans&co=GENIE.Platform%3DAndroid",
    },
  },
];
