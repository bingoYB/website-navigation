---
title: 在线图片处理工具推荐：压缩、抠图、放大与 GIF 制作
description: 图片太大传不上去、想换掉背景、旧图太模糊，或者要把视频做成 GIF，都可以在浏览器里完成。这份清单按任务整理在线图片工具，写明免费版的张数和大小限制，以及哪些在本机处理、哪些需要上传图片。
category: tools
updated: 2026-12-24
sections:
  - heading: 压缩图片体积
    intro: 只处理一两张、想看清画质变化，用 Squoosh；一次处理一批，用后两个。
    sites:
      - url: https://squoosh.app/
        note: 在浏览器本地压缩，图片不上传，可以拖动分割线对比画质，还能转成 WebP 或 AVIF；一次只能处理一张，英文界面。
      - url: https://tinyjpg.com/
        note: 拖进去就自动压缩，不用调参数；免费版每次最多 20 张，单张不超过 5 MB，图片需要上传。
      - url: https://www.iloveimg.com/zh-cn
        note: 中文界面，压缩、改尺寸、转 JPG 和加水印都能批量做；免费版这些功能每次最多 30 张，去背景每次 3 张。
  - heading: 修图和抠图
    sites:
      - url: https://www.photopea.com/
        note: 在浏览器里编辑 PSD，图层、蒙版和选区都有，适合改模板和精细抠图；文件在本机处理，免费版有广告。
      - url: https://photokit.com/
        note: 一键去背景、擦除杂物和提升清晰度，也支持批量处理，适合不想动手画选区的人；非会员下载图片会受到限制。
  - heading: 放大模糊的小图
    sites:
      - url: https://bigjpg.com/
        note: 用 AI 放大图片并降噪，插画和照片可以分开选；免费版每月 20 张，单张不超过 5 MB，最高放大 4 倍。
  - heading: 制作和修改 GIF
    sites:
      - url: https://ezgif.com/
        note: 视频转 GIF、裁剪、压缩、加字都有，免注册、无水印；上传文件最大 200 MB，最后一次操作一小时后自动删除，不少工具还能选本地处理。
  - heading: 处理 SVG 和查看照片信息
    sites:
      - url: https://jakearchibald.github.io/svgomg/
        note: 清理 SVG 里的多余代码，每个选项都能单独开关并实时预览，适合前端和设计师；精度调得太低会让图形变形。
      - url: https://exif.tuchong.com/
        note: 查看照片的相机、镜头、拍摄时间和部分机型的快门次数；要上传原图，经过 Photoshop 处理的照片会丢失部分信息。
faq:
  - q: remove.bg 还能用吗？
    a: 独立网站已经停止服务。从 2026 年 12 月 1 日起，remove.bg 的去背景功能并入 Canva，打开原网址会跳转到 Canva 可画。临时抠图可以改用 PhotoKit 或 iLoveIMG，需要精细处理时用 Photopea。
  - q: 哪些工具不会上传我的图片？
    a: Squoosh 和 Photopea 官方都说明在本机处理，不上传图片。Ezgif 要选择带有 Local 字样的本地处理模式。其他工具通常要把图片传到服务器，证件照和未公开的设计稿不要用。
  - q: 图片压缩后还是超过上传限制怎么办？
    a: 先把图片的宽高缩小到实际需要的尺寸，再压缩质量。手机照片常有几千像素宽，缩小尺寸往往比继续降低质量更有效，也更不容易看出画质损失。
---

## 怎么选

- **网页配图、公众号图片**：用 [Squoosh](/articles/squoosh) 缩小尺寸后转成 WebP；平台不支持 WebP 时选 MozJPEG。
- **一批商品图或活动照片**：用 TinyJPG 或 iLoveIMG 批量处理，先拿一张试效果。
- **改海报模板、换文字**：用 [Photopea](/articles/photopea) 打开 PSD，保留图层另存一份。
- **截图或小图要放大**：Bigjpg 适合线条清楚的插画。AI 放大的细节是推算出来的，不能用来辨认模糊的文字或人脸。

## 处理前先留一份原图

压缩、放大和去背景都会改变原始数据，处理完很难恢复。先复制一份再操作，下载后放大到 100% 检查文字边缘、头发和渐变区域。

免费张数和文件大小随时可能调整，以各网站页面的说明为准。
