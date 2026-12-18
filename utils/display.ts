const summaries: Record<string, string> = {
  今日热榜: "聚合全网热门资讯",
  微博: "随时随地发现新鲜事",
  github: "开源项目与代码托管",
  知乎: "有问题，上知乎",
  "36氪": "科技与商业新动态",
  掘金: "开发者技术社区",
  大米星球: "电影、剧集与动漫",
  和风天气网: "天气预报与实况",
  Doc2X: "文档解析与翻译",
  PDF文件转换: "PDF 转换与编辑",
  在线文件格式转化: "音视频与文档格式转换",
  白描网页版: "图片文字识别",
  在线photoshop: "在线图像编辑",
  图片背景消除: "一键去除图片背景",
  图片压缩: "JPG 图片体积优化",
  "carbon--代码图片生成": "生成代码分享图",
  快速生成服务: "数据库与身份验证",
  在线工具: "程序员的工具箱",
};
const titles: Record<string, string> = {
  github: "GitHub",
  和风天气网: "和风天气",
  PDF文件转换: "Smallpdf",
  在线文件格式转化: "CloudConvert",
  白描网页版: "白描",
  在线photoshop: "Photopea",
  图片背景消除: "remove.bg",
  图片压缩: "TinyJPG",
  "carbon--代码图片生成": "Carbon",
  快速生成服务: "Supabase",
  在线工具: "Tool.lu",
};

export const displayName = (name: string) => titles[name] || name;
export const summary = (name: string, desc: string) => summaries[name] || desc;
