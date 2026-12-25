---
title: draw.io 是什么？免费在线画流程图、架构图，导出和保存方法
description: draw.io（网址 app.diagrams.net）是一款免费的在线画图工具，打开网页就能画流程图、架构图、UML 和组织结构图，不用注册，没有付费墙。本文介绍怎么快速画出第一张图、文件该存成哪种格式，以及导出图片模糊、文字丢失时怎么处理。
site: https://app.diagrams.net/
category: tools
tags:
  - 流程图
  - 架构图
  - UML
  - 在线画图
published: 2026-12-25
updated: 2026-12-25
sources:
  - title: draw.io 官网（免费说明与存储方式）
    url: https://www.drawio.com/
  - title: draw.io 文档：保存格式
    url: https://www.drawio.com/docs/manual/editor/save-file-formats/
  - title: draw.io 文档：图表数据的安全与隐私
    url: https://www.drawio.com/docs/security/
  - title: draw.io 文档：不同存储位置的功能差别
    url: https://www.drawio.com/docs/manual/file-storage-locations-compare/
  - title: draw.io 文档：SVG 文字显示不正常的原因
    url: https://www.drawio.com/docs/manual/export/svg-export-text-problems/
faq:
  - q: draw.io 和 diagrams.net 是同一个东西吗？
    a: 是。编辑器的网址是 app.diagrams.net，官网和文档在 drawio.com，由同一家公司开发和运营。
  - q: draw.io 能打开 Visio 文件吗？
    a: 能导入 .vsdx，也支持较旧的 .vsd，复杂图形导入后可能有差别，要检查一遍。导出列表里没有 Visio 格式，对方必须用 Visio 时要提前确认。
  - q: 我画的图会被上传到他们的服务器吗？
    a: 平时不会，图只在浏览器和你选的存储位置之间传递。例外是导出 PDF 时要送到官方服务器转换，官方说明转换完立即删除。内部机密图可以改用桌面版。
  - q: 多人能同时编辑一张图吗？
    a: 可以，但图要存在 Google Drive 或 OneDrive 里，并给对方编辑权限。存在本机的文件不能实时协作。
alternatives:
  - https://excalidraw.com/
  - https://www.processon.com/
  - https://www.edrawmax.cn/
---

## 先弄清它的定位

draw.io 适合画规整的图：流程图、系统架构图、网络拓扑、UML、组织结构图。它没有自己的云端账号，图存在哪里由你决定，可以是电脑、浏览器，也可以是 Google Drive、OneDrive 或 GitHub。

官网写明在线版一直免费，没有付费墙，也不用注册。桌面版同样免费，支持 Windows、macOS 和 Linux，画图时不需要联网。

想要随手涂的草图感，用 [Excalidraw](/articles/excalidraw) 更合适；团队主要在国内、需要中文模板和在线账号，可以看 ProcessOn。

## 五分钟画出第一张图

现在的在线版已经换成新界面，下面的按钮名称以中文界面为准。如果打开是英文，在网址后面加上 `?lang=zh` 就能切换。

1. 打开网页，左侧“形状”面板里点一个矩形，双击图形输入文字。
2. 选中图形，按住 Alt + Shift 再按方向键，会复制出下一个图形并自动连线。Mac 上是 Option + Shift。画流程图时，这一招比拖拽快得多。
3. 找不到需要的图标，就在面板底部点“更多图形”，按类别勾选图形库。
4. 点“文件”里的“另存为...”，位置选“设备”或“下载”（不同浏览器显示的不一样），就会在电脑上得到一个 .drawio 文件。

不想从零开始，点顶部工具栏的加号：

- **模板...**：从 400 多个示例开始改。
- **文本或大纲...**：粘贴一段列表，生成树状图或流程图。
- **Mermaid、PlantUML 或 SQL**：粘贴代码，得到可以继续编辑的图形。可以让 AI 助手写好 Mermaid 代码，再贴进来调整。

## 保存和导出，选哪种格式

| 你要做的事 | 推荐做法 | 注意 |
| --- | --- | --- |
| 以后还要改 | 另存为 .drawio | 官方推荐的默认格式 |
| 放进 Word、PPT 或聊天窗口 | 导出 PNG，大小选 2× 或 3× | 默认是 1×，我们试的四个方框只有 364 × 236 像素，放大会糊 |
| 一张图片，既能看又能改 | 导出 PNG 时保留“包含绘图副本” | 部分图片网站会重新压缩，图里的编辑数据会丢 |
| 放在网页上 | 导出 SVG | 放大不模糊 |
| 打印或发正式文件 | 导出 PDF | 需要联网，由官方服务器转换 |

“包含绘图副本”默认是勾上的。这意味着收到图片的人把它拖回 draw.io 就能编辑原图，发给外部之前，不想让对方改就把它取消。

## 导出后不对劲怎么办

- **图片是黑底**：界面处于深色模式时，导出的“外观”也会跟着选深色，在导出窗口改成“浅色”。
- **SVG 里的文字不见了**：用 Illustrator、Inkscape 或 Office 打开时常见，因为文字是按网页方式存的。选中全部图形，在右侧“文本”面板的高级选项里取消“自动换行”和“格式化文本”再导出，或者改用 PDF。
- **PDF 四周空白太大**：导出选项里勾选“裁剪”，页面会缩到图形大小。

## 不要只存在浏览器里

“另存为”的位置里有一项“浏览器”，图会存在当前浏览器的本地数据中，清理浏览器数据或换电脑就没有了，长期要用的图请存成文件或放进网盘。

自动保存也有条件：官方说明存到网盘时默认开启，新建后还没选过存储位置的图不会自动保存。标题下面显示“未保存”时，不要急着关页面。
