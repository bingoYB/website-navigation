---
title: Doc2X 是什么？把带公式和表格的 PDF 转成 Markdown、Word
description: Doc2X 是一款在线文档解析工具，可以把 PDF、扫描件和图片里的正文、公式与表格转换成 Markdown、LaTeX、Word 等可编辑格式，也能整篇翻译 PDF。本文介绍它适合处理哪些文件、怎么用，以及文件大小、阅读顺序等需要注意的限制。
site: https://doc2x.noedgeai.com/
category: tools
tags:
  - 文件转换
  - PDF
  - Markdown
  - 公式识别
published: 2026-12-19
updated: 2026-12-19
sources:
  - title: Doc2X 解析功能介绍
    url: https://doc2x.noedgeai.com/help/zh-cn/introduction/doc2x-parse-features.html
  - title: Doc2X 翻译功能介绍
    url: https://doc2x.noedgeai.com/help/zh-cn/introduction/doc2x-translate-features.html
  - title: Doc2X 套餐与使用额度
    url: https://doc2x.noedgeai.com/pricing
  - title: Doc2X 常见问题
    url: https://doc2x.noedgeai.com/help/zh-cn/faq/doc2x-faq.html
faq:
  - q: Doc2X 可以免费用吗？
    a: 可以免费试用。免费页数和登录后的额度会在页面提示中显示，套餐价格以官网的套餐页面为准。
  - q: Doc2X 支持哪些文件？
    a: 支持 PDF 和扫描版 PDF，以及 JPEG、PNG、WEBP 图片。DOCX 和 PPTX 会先转换成 PDF 再解析，旧版 .doc 和 .ppt 需要先另存为新格式。
  - q: 一次最多能上传多大的文件？
    a: 解析时 PDF 最大 300 MiB、最多 1000 页，单张图片最大 3 MiB。翻译时的页数上限因模式而异，保留排版的模式最多 700 页。
alternatives:
  - https://smallpdf.com/
  - https://web.baimiaoapp.com/
  - https://cloudconvert.com/
---

## Doc2X 是什么

Doc2X 是一个在线解析 PDF 和图片的工具。它会识别文档里的正文、公式和表格，把结果整理成可以继续编辑的格式。网页版同时提供 PDF 和 DOCX 翻译。

和普通的 PDF 转 Word 工具相比，它更关注公式和表格：支持文字与公式混排、中文公式等情况，Markdown 中的表格用 HTML 表示，以保留合并单元格。

## 适合谁

- 需要把论文、教材或讲义里的公式整理成 Markdown 或 LaTeX 的学生和研究人员。
- 想把扫描版资料转成可编辑文档，再导入笔记软件或知识库的人。
- 需要对照阅读外文 PDF，希望译文尽量保留原有排版的人。

## 核心功能

- **多种导出格式**：Word、WPS（兼容 MathType 公式）、Markdown、LaTeX，表格还可以导出为 Excel。
- **公式与表格识别**：公式转为可编辑格式；表格支持合并单元格和旋转表格，部分导出设置可以合并跨页表格。
- **PDF 翻译**：支持双语对照、保留排版等模式，可以选择翻译模型和目标语言，并用 CSV 词表统一术语。
- **自动清理页眉页脚**：解析时会去掉页眉页脚，让正文更连贯。

## 怎么用

1. 打开 Doc2X 网页版，上传 PDF 或图片。
2. 解析完成后，先在预览里抽查公式、表格和段落顺序。
3. 选择需要的导出格式下载。导出 Markdown 时注意保留同时生成的图片文件夹。
4. 把结果粘贴到支持数学公式的编辑器里，再检查一遍排版。

操作细节可以参考 [Doc2X 使用指南](/tools/doc2x)。

## 限制与注意

- 解析的 PDF 最大 300 MiB、最多 1000 页；单张图片不超过 3 MiB。
- 官方提醒，多栏排版的阅读顺序、标题层级和代码缩进需要在结果中人工检查；双栏论文要留意跨栏的段落。
- 复杂的单元格和嵌套表格不一定能准确还原，上下标、分数和大型方程组也需要逐个核对。
- 页眉页脚会被自动去掉。如果文件把正文内容放在页眉页脚里，需要手动补回。
- 网页版不再提供 API 调用，开发者接口需要到官方开放平台单独开通和计费。
