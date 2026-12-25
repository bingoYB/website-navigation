---
title: HandBrake 是什么？免费压缩视频的软件，预设和 RF 值怎么选
description: HandBrake 是一款免费开源的视频转码软件，能把手机、相机和录屏的大文件压小，或转成通用的 MP4，支持 Windows、macOS 和 Linux。本文用官方测试数据说明各个预设差多少、RF 值该填几，以及为什么有时会越压越大。
site: https://handbrake.fr/
category: tools
tags:
  - 视频压缩
  - 格式转换
  - 开源
  - MP4
published: 2026-12-25
updated: 2026-12-25
sources:
  - title: HandBrake 下载页
    url: https://handbrake.fr/downloads.php
  - title: HandBrake 文档：能做什么、不能做什么
    url: https://handbrake.fr/docs/en/1.10.0/introduction/about.html
  - title: HandBrake 文档：调整画质
    url: https://handbrake.fr/docs/en/1.10.0/workflow/adjust-quality.html
  - title: HandBrake 文档：各预设的速度与文件大小
    url: https://handbrake.fr/docs/en/1.10.0/technical/performance.html
  - title: HandBrake 文档：系统要求
    url: https://handbrake.fr/docs/en/1.10.0/technical/system-requirements.html
faq:
  - q: HandBrake 有中文界面吗？
    a: 有，默认跟随系统语言。软件完全免费，请从 handbrake.fr 下载，名字相近、要求付费的网站不要用。
  - q: 能把视频压到指定大小吗，比如 25 MB？
    a: 可以用 Web 分类里 Social 开头的预设，名称写明了大小和时长，例如 Social 25 MB 5 Minutes 360p60，表示 5 分钟以内的视频压到 25 MB 以下。时长越长，分辨率越低。
  - q: HandBrake 能合并或剪辑视频吗？
    a: 不能合并。只能按时间或章节截取其中一段再转换，要剪辑和拼接请用剪辑软件。
  - q: 打不开爱奇艺、腾讯视频缓存的文件怎么办？
    a: 这类文件有加密保护，HandBrake 不处理任何带版权保护的内容，也没有设置可以绕过。
alternatives:
  - https://cloudconvert.com/
  - https://123apps.com/cn/
  - https://www.videolan.org/
---

## 什么时候用得上

- 手机或相机拍的视频太大，发不出去、占满硬盘。
- 录屏得到的 MKV、MOV，播放器或网站不认。
- 一整个文件夹的视频要按同样的设置处理。

文件只有几十 MB、偶尔转一次，用网页工具更方便。HandBrake 的优势是不限大小、不用上传，全在自己电脑上完成，代价是要花时间等。

它每次都会重新编码，不存在“无损转换”。只想把 MKV 换成 MP4 而不动画质，它不是合适的工具，用 [OBS Studio](/articles/obs-studio) 的“录像转封装”就行。

## 压一个视频，五步就够

1. 把视频拖进窗口，等它扫描完。
2. 在“预设”里选一个，拿不准就用默认的 Fast 1080p30。
3. 在底部填好目标路径，不要和原文件同名同位置。
4. 点“预览”，编码十几秒看看效果。
5. 点“开始编码”。多个文件就逐个“添加到队列”，再启动队列。

确认新文件能从头播到尾、声音同步之后，再删原片。

## 预设差多少：官方测试数据

官方用同一段 12 分 14 秒的 4K 影片做过测试，都输出 1080p：

| 预设 | 文件大小 | 编码速度 |
| --- | --- | --- |
| Very Fast 1080p30 | 321 MB | 33 帧/秒 |
| Fast 1080p30 | 504 MB | 19 帧/秒 |
| HQ 1080p30 Surround | 748 MB | 13 帧/秒 |
| Super HQ 1080p30 Surround | 984 MB | 7 帧/秒 |

测试用的是一台 2010 年的 Mac Pro，现在的电脑会快很多，但比例可以参考：从 Fast 换到 Super HQ，文件约大一倍，时间约三倍。两个 HQ 预设还多存了一条环绕声音轨。

名称里的 1080p30 是上限，1080p 60 帧的录屏用它会变成 30 帧。游戏录像想保留 60 帧，在“视频”标签里把帧率改成“与源视频相同”。

## RF 值怎么填

RF 控制画质，**数字越小越清晰，文件也越大**。官方对 x264 和 x265 的建议是：

| 输出分辨率 | 建议范围 |
| --- | --- |
| 480p | 18–22 |
| 720p | 19–23 |
| 1080p | 20–24 |
| 4K | 22–28 |

一次调 1 到 2 格就能看出差别。有两点容易弄错：

- 不同编码器的数字不能直接比较，x264 的 22 和 x265 的 22 不是同一种画质。
- 苹果 VideoToolbox 编码器方向相反，数字越大越清晰。记不住就看滑块，向右总是更清晰。

## 为什么越压越大

手机和网站给的视频往往已经压得很小。如果 RF 填得太低，HandBrake 会花大量空间去保留原片里的噪点和压缩痕迹，结果反而变大。处理方法按效果排序：

1. 把 RF 调高 2 到 4。
2. 4K 视频只在手机上看，改用 1080p 预设。
3. 编码器换成 H.265，同样画质下更小，但编码明显更慢，老电视和旧电脑可能放不了。

等得太久，可以选 Hardware 分类的预设，用显卡编码。官方的说法是速度快得多，代价是画质有所下降，或者文件更大。

## 字幕和打不开的问题

- **外挂 SRT**：在“字幕”标签里点“导入字幕”，编码要选对，中文字幕常见的是 UTF-8 或 GBK，选错了会没有字幕。勾选“嵌入视频”后字幕会印在画面上，关不掉。
- **MKV 里的图形字幕**：转成 MP4 时只能印一条到画面上，想保留多条就输出 MKV。
- **Windows 上打不开**：官方要求 Windows 10 或更新版本，并安装 .NET Desktop Runtime，缺少时按提示下载“桌面运行时”。
