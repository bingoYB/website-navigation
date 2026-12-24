---
title: Squoosh 是什么？在浏览器本地压缩图片的开源工具
description: Squoosh 是 Google Chrome 团队开源的图片压缩网页，图片在你的浏览器里处理，不会上传到服务器。它可以左右对比压缩前后的画质，转换成 WebP、AVIF 等格式并调整尺寸。本文介绍它适合谁、各格式怎么选，以及只能逐张处理等限制。
site: https://squoosh.app/
category: tools
tags:
  - 图片压缩
  - WebP
  - AVIF
  - 开源
published: 2026-12-24
updated: 2026-12-24
sources:
  - title: Squoosh 官网
    url: https://squoosh.app/
  - title: Squoosh 开源仓库与隐私说明（GitHub）
    url: https://github.com/GoogleChromeLabs/squoosh
faq:
  - q: Squoosh 会上传我的图片吗？
    a: 不会。官方说明所有压缩都在本地完成，图片不会发送到服务器。网站使用 Google Analytics 统计访问情况，会记录压缩前后的文件大小。
  - q: Squoosh 能批量压缩图片吗？
    a: 网页版一次只能打开一张。需要批量处理时，可以用 TinyJPG 或 iLoveIMG，但图片要上传到它们的服务器。
  - q: WebP 和 AVIF 该选哪个？
    a: 网页配图优先选 WebP，体积小、编码快。想进一步减小体积再试 AVIF，它编码更慢，导出后要确认目标平台能正常显示。
alternatives:
  - https://tinyjpg.com/
  - https://www.iloveimg.com/zh-cn
  - https://www.photopea.com/
---

## Squoosh 是什么

Squoosh 是一个在浏览器里压缩图片的网页工具，由 GoogleChromeLabs 开源维护，采用 Apache 2.0 许可证。打开网页、拖入图片就能用，不需要注册。

它最大的特点有两个：压缩在本机完成，图片不上传；画面中间有一条可以拖动的分割线，左边看原图，右边看压缩后的效果，适合逐张调到满意为止。

## 适合谁

- 给博客、公众号或网页准备配图，希望图片加载更快的人。
- 不想把证件照、设计稿上传到第三方服务器的人。
- 想比较 JPEG、WebP、AVIF 实际差别的开发者和设计师。

## 核心功能

- **多种编码格式**：可以输出 MozJPEG、WebP、AVIF、OxiPNG、QOI，以及标注为测试版的 JPEG XL。
- **画质对比**：放大后拖动分割线，能看清文字边缘和渐变区域的变化。
- **调整尺寸**：打开 Resize，输入新的宽高。
- **减少颜色**：打开 Reduce palette，适合颜色不多的截图和图标。

## 不同格式差多少

我们用 Squoosh 自带的示例照片做了一次对比。原图是 3872×2592 的 JPEG，大小 2.79 MB，全部使用默认参数，没有缩小尺寸：

| 输出格式 | 默认质量 | 压缩后 | 减少 |
| --- | --- | --- | --- |
| MozJPEG | 75 | 862 kB | 69% |
| WebP | 75 | 704 kB | 75% |
| AVIF | 50 | 276 kB | 90% |

不同编码器的质量数值不能直接比较，这个结果也只代表这一张照片。同样的设置换成截图或插画，差别会不一样，最终要看对比画面。

## 怎么用

1. 打开 Squoosh，把图片拖进页面，或者从剪贴板粘贴。
2. 图片明显大于需要的尺寸时，先在右侧打开 Resize 缩小宽高。这一步通常最省体积。
3. 在 Compress 里选择格式，拖动 Quality 调整质量。
4. 放大画面，拖动分割线检查人脸、文字和纯色区域。
5. 满意后点击下载按钮保存，原图另外留一份。

## 限制与注意

- 一次只能处理一张图片，没有批量功能。
- 界面只有英文，常用的只有 Resize、Compress 和 Quality 几项。
- 处理速度取决于你的电脑，大图转 AVIF 需要多等几秒。
- WebP v2 标注为不稳定，JPEG XL 标注为测试版，正式发布的图片不要用这两种格式。

需要抠图、放大或制作 GIF，可以看 [在线图片处理工具推荐](/topics/image-tools)。
