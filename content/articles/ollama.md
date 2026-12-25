---
title: Ollama 是什么？在自己电脑上运行大模型，需要多大内存
description: Ollama 是一款在自己电脑上下载和运行开源大模型的工具，支持 Windows、macOS 和 Linux，本地运行免费、不限次数，对话不会离开电脑。本文按内存大小说明能跑哪些模型，并附上模型换盘、上下文太短和只用到 CPU 时的处理方法。
site: https://ollama.com/
category: dev
tags:
  - 本地大模型
  - AI 开发
  - 命令行
  - 隐私
published: 2026-12-25
updated: 2026-12-25
sources:
  - title: Ollama 价格页（本地与云端的收费方式）
    url: https://ollama.com/pricing
  - title: Ollama 文档：本地使用常见问题
    url: https://docs.ollama.com/faq
  - title: Ollama 文档：Windows 系统要求与存储位置
    url: https://docs.ollama.com/windows
  - title: Ollama 文档：上下文长度
    url: https://docs.ollama.com/context-length
  - title: Ollama 模型库：gpt-oss
    url: https://ollama.com/library/gpt-oss
faq:
  - q: Ollama 收费吗？
    a: 在自己电脑上运行模型免费，也不限次数。收费的是云端模型，按用量计费或订阅 Pro、Max，价格以官网为准。
  - q: 没有独立显卡能用吗？
    a: 能，模型会改用 CPU 和内存运行，只是明显变慢，建议从 4B 以下的小模型开始。苹果 M 系列芯片可以直接用自带的 GPU，Intel 芯片的 Mac 只能用 CPU。
  - q: 用 Ollama 聊天，内容会被上传吗？
    a: 运行本地模型时不会。名称以 :cloud 结尾的模型在 Ollama 的服务器上运行，内容会发送过去处理，官方称不记录、不用于训练。
  - q: 怎么让 Ollama 不要开机自启？
    a: Windows 在任务管理器的“启动应用”里禁用 ollama；macOS 在系统设置的登录项里，关掉允许后台运行的 Ollama。
alternatives:
  - https://lmstudio.ai/
  - https://openrouter.ai/
  - https://siliconflow.cn/
---

## 一句话理解 Ollama

平时用 ChatGPT、豆包，模型跑在对方的服务器上。Ollama 把开源模型下载到你的电脑，一条命令就能开始对话，还会在本机开一个接口，让编辑器、笔记软件和自己写的程序来调用。

适合处理不方便上传的资料，或者正在做 AI 应用的人。只想要一个聪明的聊天助手，在线服务通常比家用电脑能跑的模型好，也省事得多。不习惯命令行的话，可以试试用图形界面管理模型的 LM Studio。

## 我的电脑能跑多大的模型

最简单的判断方法：看模型文件的大小，它至少要能放进显存（独立显卡）或内存（苹果 M 系列和纯 CPU），还要给系统和上下文留出余地。

| 可用显存或内存 | 可以先试 | 下载大小 |
| --- | --- | --- |
| 8 GB | qwen3.5:4b | 3.3–4.0 GB |
| 16 GB | qwen3.5:9b、gemma4:12b | 6.6–8.0 GB |
| 16 GB，且基本不开别的程序 | gpt-oss:20b | 14 GB，官方称最低 16 GB 内存可运行 |
| 24–32 GB | qwen3.5:27b | 17–20 GB |
| 80 GB 以上 | gpt-oss:120b | 65 GB |

前两列的搭配是我们按下载大小给出的估计，大小取自 2026 年 12 月的官方模型库。苹果电脑的内存要和系统共用，卡在边界时选小一档。

## 上下文越长，占用越多

除了模型本身，上下文也占内存。我们在一台 24 GB 内存的 M5 Pro 上，用只有 0.5B 的 qwen2.5 做了测试，`ollama ps` 显示的占用是：

| 上下文长度 | 占用 |
| --- | --- |
| 4,096 | 479 MB |
| 16,384 | 693 MB |
| 32,768 | 928 MB |

同一个模型，占用几乎翻倍。反过来也要注意：显存小于 24 GB 时，Ollama 默认只给 4K 上下文，约等于几千个汉字，长文档放进去会有一部分读不到。在应用设置里拖动上下文滑块，或者设置环境变量 `OLLAMA_CONTEXT_LENGTH` 就能调大。

## 安装和第一次对话

1. 从官网下载安装包。Windows 要求 10 22H2 或更新版本，不需要管理员权限；macOS 要求 14 或更新版本。
2. 打开终端，输入 `ollama run qwen3.5:4b`，第一次会先下载模型。
3. 出现提示符后直接打字，输入 `/bye` 退出。
4. 用 `ollama list` 看装了哪些模型，`ollama rm 模型名` 删除不用的。

其他程序要连接它，地址是 `http://localhost:11434`。

## 常见问题怎么排查

| 现象 | 处理 |
| --- | --- |
| 回答很慢 | 运行 `ollama ps`，PROCESSOR 一栏出现 CPU，说明显存放不下，换小一号的模型或调小上下文 |
| C 盘被占满 | 新建用户环境变量 `OLLAMA_MODELS` 指向其他盘，退出托盘图标后重新打开 |
| 有 NVIDIA 显卡却没用上 | 先升级驱动，Windows 要求 551.61 或更新版本 |
| 聊完了还占着内存 | 模型默认保留 5 分钟，用 `ollama stop 模型名` 立即释放 |
| 走代理下载失败 | 设置 `HTTPS_PROXY`，不要设置 `HTTP_PROXY`，后者可能影响本机连接 |

## 两个安全提醒

- 官网模型库默认把云端模型排在一起显示。只想在本地跑，就在筛选里选 Local；要彻底关掉云端功能，设置环境变量 `OLLAMA_NO_CLOUD=1` 后重启。
- 不要为了让别的设备访问，就把 `OLLAMA_HOST` 改成 `0.0.0.0` 再暴露到公网。它默认只监听本机，这样改之后，能连上的人都可以用你的电脑跑模型。
