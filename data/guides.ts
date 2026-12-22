import { often, sites } from "./index";
import type { Site } from "./schema";

// `updated` is the day the text was last written or revised. Change it
// together with the text: it is shown on the page and sent to search engines.
export const guideEntries = [
  {
    slug: "doc2x",
    host: "doc2x.noedgeai.com",
    topic: "文件转换",
    tip: "先取一页带表格或公式的样张转成 Markdown，核对上下标、合并单元格和阅读顺序，再处理整份文稿。",
    question: "带公式的 PDF 怎么转成 Markdown？",
    answer:
      "Doc2X 可以解析 PDF 中的正文、公式和表格。上传文档后，从解析结果中复制 Markdown，粘贴到支持数学公式的编辑器中检查排版。",
    source:
      "https://doc2x.noedgeai.com/help/zh-cn/introduction/doc2x-parse-features.html",
    sourceTitle: "Doc2X 解析功能介绍",
    updated: "2026-12-18",
  },
  {
    slug: "smallpdf",
    host: "smallpdf.com",
    topic: "文件转换",
    tip: "合并扫描页前先统一纸张方向，导出后检查页数和顺序。需要保留签名的文件请留存原件。",
    question: "怎么把多个 PDF 合成一个文件？",
    answer:
      "Smallpdf 可以把多份 PDF 按指定顺序合并。选择要合并的文件，拖动缩略图调整顺序，确认后下载合并的 PDF。",
    source: "https://smallpdf.com/merge-pdf",
    sourceTitle: "Smallpdf 合并 PDF",
    updated: "2026-12-18",
  },
  {
    slug: "cloudconvert",
    host: "cloudconvert.com",
    topic: "文件转换",
    tip: "先转换一小段视频，确认开头和结尾没有缺音。需要保留画面或字幕时，请同时保存原视频。",
    question: "怎么把视频转成音频文件？",
    answer:
      "CloudConvert 可以把 MP4 视频转换成 MP3 音频。选择带有音轨的视频，把输出格式设为 MP3，转换后下载并试听。",
    source: "https://cloudconvert.com/mp4-to-mp3",
    sourceTitle: "CloudConvert 的 MP4 转 MP3 工具",
    updated: "2026-12-18",
  },
  {
    slug: "baimiao",
    host: "web.baimiaoapp.com",
    topic: "文件转换",
    tip: "拍照取字时让纸面平整、避开反光，裁掉无关区域。复制结果前逐个检查数字、日期和相似字符。",
    question: "怎样复制照片里的文字？",
    answer:
      "白描网页版可以用 OCR 将照片上的文字识别为可复制的文本。上传图片，核对识别结果后，把需要的段落复制到文档中。",
    source: "https://web.baimiaoapp.com/",
    sourceTitle: "白描网页版文字识别",
    updated: "2026-12-18",
  },
  {
    slug: "photopea",
    host: "www.photopea.com",
    topic: "图片处理",
    tip: "修改 PSD 模板时先复制要调整的图层，保留可编辑的源文件，然后另外导出用于分享的图片。",
    question: "怎么在浏览器里改 PSD 并保留图层？",
    answer:
      "Photopea 可以在浏览器里打开和编辑 PSD。修改后用“保存为 PSD”保留图层，需要发给别人预览时再单独导出 PNG 或 JPG。",
    source: "https://www.photopea.com/learn/opening-saving",
    sourceTitle: "Photopea 打开与保存文件指南",
    updated: "2026-12-18",
  },
  {
    slug: "remove-bg",
    host: "www.remove.bg",
    topic: "图片处理",
    tip: "选择主体轮廓清晰的照片。抠图后分别放在深浅背景上查看边缘，保留透明区域时选 PNG。",
    question: "怎么把照片背景变透明？",
    answer:
      "remove.bg 可以自动把主体从背景中分离。上传照片后下载透明背景的 PNG，再把它放进海报或演示文稿中。",
    source: "https://www.remove.bg/zh",
    sourceTitle: "remove.bg 背景移除工具",
    updated: "2026-12-18",
  },
  {
    slug: "tinyjpg",
    host: "tinyjpg.com",
    topic: "图片处理",
    tip: "先保留原图，压缩后以实际展示尺寸对照文字和渐变区域，权衡清晰度与页面加载体积。",
    question: "怎么缩小 JPG 图片的文件体积？",
    answer:
      "TinyJPG 可以压缩 JPG 图片。上传原图后下载压缩版，比较前后文件大小。如果上传平台限制的是像素尺寸，还需要另外调整宽高。",
    source: "https://tinyjpg.com/",
    sourceTitle: "TinyJPG 图片压缩说明",
    updated: "2026-12-18",
  },
  {
    slug: "carbon",
    host: "carbon.now.sh",
    topic: "开发效率",
    tip: "分享代码前先替换密钥和内部地址，再设置语言和主题。长代码建议拆成几张图并附可复制文本。",
    question: "怎么把代码做成带语法高亮的图片？",
    answer:
      "Carbon 可以把代码片段排成带语法高亮的图片。粘贴代码，选择语言和配色，调整画面宽度，再导出 PNG 或 SVG。",
    source: "https://github.com/carbon-app/carbon",
    sourceTitle: "Carbon 官方项目说明",
    updated: "2026-12-18",
  },
  {
    slug: "supabase",
    host: "supabase.com",
    topic: "开发效率",
    tip: "做原型时先用样例数据验证登录和读写权限，再接入正式数据。管理密钥应保留在服务端。",
    question: "做应用原型，如何同时接入数据库和登录？",
    answer:
      "Supabase 在同一个项目中提供 PostgreSQL 数据库和 Auth 身份验证。可以先建一张业务表，再接入登录，让记录关联到对应用户。",
    source: "https://supabase.com/docs",
    sourceTitle: "Supabase 开发文档",
    updated: "2026-12-18",
  },
  {
    slug: "tool-lu",
    host: "tool.lu",
    topic: "开发效率",
    tip: "调试 JSON 时先用脱敏样例检查字段类型和嵌套关系，注意数字字符串和空值的区别。",
    question: "怎样把 JSON 样例转成 Go 结构体？",
    answer:
      "Tool.lu 的 JSON 编辑器可以根据样例生成 Go 结构体。粘贴有代表性的 JSON，选择生成 Go 结构体，再检查可空字段和数组元素的类型。",
    source: "https://tool.lu/json/",
    sourceTitle: "Tool.lu JSON 编辑器",
    updated: "2026-12-18",
  },
] as const;

/**
 * Pairs each guide with its catalog entry. The catalog is edited online and
 * the daily snapshot sync rebuilds the site, so a guide whose site was
 * removed or marked disabled is skipped with a warning instead of failing
 * the build. Guides may point at any category (the taxonomy moved Carbon,
 * Tool.lu and Supabase to 开发); listed categories win over the hidden one.
 */
export function resolveGuides(
  catalog: Site[],
  warn: (message: string) => void = console.warn,
) {
  return guideEntries.flatMap(({ host, ...entry }) => {
    const site = catalog.find(
      (item) => new URL(item.url).hostname === host && !item.disabled,
    );
    if (site) return [{ ...entry, site }];
    warn(`[guides] ${entry.slug}: ${host} 不在目录中或已标记失效，跳过该指南`);
    return [];
  });
}

export const guides = resolveGuides([
  ...sites,
  ...often.flatMap((group) => group.item),
]);
