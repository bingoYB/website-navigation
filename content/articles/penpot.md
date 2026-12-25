---
title: Penpot 是什么？免费开源的在线 UI 设计工具，能不能替代 Figma
description: Penpot 是一款开源的在线界面设计和原型工具，功能接近 Figma，免费版不限文件数量，还可以部署在自己的服务器上。本文列出免费版的实际限制、从 Figma 迁移时哪些内容带得走，以及中文字体、代码标注和自己部署要注意的地方。
site: https://penpot.app/
category: design
tags:
  - UI 设计
  - 原型
  - 开源
  - Figma 替代
published: 2026-12-25
updated: 2026-12-25
sources:
  - title: Penpot 价格页
    url: https://penpot.app/pricing
  - title: Penpot 用户手册：导入与导出文件
    url: https://help.penpot.app/user-guide/export-import/export-import-files/
  - title: Penpot 官方的 Figma 导出插件说明（GitHub）
    url: https://github.com/penpot/penpot-exporter-figma-plugin
  - title: Penpot 技术手册：用 Docker 部署
    url: https://help.penpot.app/technical-guide/getting-started/docker/
faq:
  - q: Penpot 有中文界面吗？
    a: 有简体中文，登录后可以在账号设置里切换语言。帮助文档目前以英文为主。
  - q: Penpot 能直接打开 .fig 文件吗？
    a: 官方的办法不是直接打开 .fig，而是在 Figma 里安装 Penpot Exporter 插件，把文件导出成 zip，再导入 Penpot。
  - q: 用 Penpot 做的设计可以商用吗？
    a: 可以，设计稿归你自己。需要留意的是稿子里用到的字体和图片，它们各有各的授权。
  - q: 学生和公益组织有优惠吗？
    a: 官方价格页写明，教育、非营利组织和开源项目可以申请折扣。个人学习用免费版就够了。
alternatives:
  - https://www.figma.com/
  - https://js.design/
  - https://mastergo.com/
  - https://www.sketch.com/
---

## 先说结论

- **个人、学生、小团队从零开始做**：可以直接用，官方说免费版的设计功能是完整的。
- **公司不允许设计稿放在别人的服务器上**：Penpot 能自己部署，这是它最大的优势。
- **已经有一整套 Figma 文件**：先拿一个文件试着迁移，原型连线带不过来，见下文。
- **依赖大量 Figma 插件，或者甲方只收 Figma 文件**：暂时不要换。

## 免费版到底有什么限制

不限文件数量，也不限只读的访客。真正会碰到的是空间和人数：

| 项目 | Professional（免费） | Unlimited |
| --- | --- | --- |
| 价格 | 0 | 每位编辑者每月 7 美元，每月最多 175 美元 |
| 团队成员 | 最多 8 人 | 不限 |
| 存储空间 | 10 GB | 25 GB |
| 自动保存的历史版本 | 7 天 | 30 天 |
| 找回已删除的文件 | 7 天内 | 30 天内 |

官方给出的单个文件大小一般在 10 到 100 MB，10 GB 大约能放一百到上千个文件。以上是 2026 年 12 月的价格，以官网页面为准。

历史版本只留 7 天，重要的节点要自己动手“保存版本”，或者把 .penpot 文件下载到电脑里。

## 从 Figma 搬过来，哪些会丢

在 Figma 里运行 Penpot Exporter 插件，会得到一个 zip，再到 Penpot 的项目菜单里选“导入 Penpot 文件”。按官方说明：

| 内容 | 能不能带过来 |
| --- | --- |
| 形状、矢量、画板、蒙版、阴影 | 能 |
| 自动布局 | 能，变成 Flex 布局 |
| 组件、组件变体、外部组件库 | 能 |
| 颜色和文字样式 | 能 |
| 文字 | 能，字体要自己另外上传 |
| 原型连线和交互 | **不能，要重做** |

两边功能不完全对应，个别效果会有出入。文件很大时导出会慢，可以拆成几个再导。

## 中文字体怎么办

Penpot 自带 Google Fonts 的字体，思源黑体、思源宋体在里面分别叫 Noto Sans SC 和 Noto Serif SC，搜英文名才找得到。

要用苹方、阿里巴巴普惠体这类字体，到团队首页左侧的“字体”里上传，支持 TTF、OTF、WOFF 和 WOFF2。上传后整个团队都能用，所以只传有授权的字体。

## 前端同事会喜欢的地方

Penpot 的布局直接照着 CSS 来做，Flex 布局里的方向、对齐、间距，和代码里的属性一一对应，还有网格布局。

- 选中图层，切换到右侧的“检查”，能看尺寸、间距和现成的 CSS、HTML、SVG 代码，免费版也能用。
- 在图层上点右键，选“复制为 CSS”，要连里面的图层一起复制，就选带“嵌套图层”的那一项。
- 导出的 .penpot 文件其实是一个压缩包，里面是 JSON 和图片，不用 Penpot 也能读出内容。

## 自己部署要准备什么

官方提供 Docker Compose、Kubernetes 等方式，个人和小团队用 Docker Compose 最简单。动手前看这三条：

1. **配置**：官方说 4 核 CPU、16 GB 内存足够支撑数千人，小团队可以低很多。设计时主要靠浏览器运算，使用者自己的电脑反而不能太旧。
2. **改密钥**：官方配置文件里的 `PENPOT_SECRET_KEY` 是公开的默认值，上线前一定要换成随机字符串。
3. **升级**：不要跨很多版本一次升上去，官方建议小步更新，升级前先备份数据。

自己部署不限人数，代价是服务器、备份和升级都由你负责。
