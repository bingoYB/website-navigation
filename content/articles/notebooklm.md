---
title: NotebookLM 是什么？资料问答笔记，现名 Gemini Notebook
description: NotebookLM 是 Google 的 AI 研究笔记，现已更名为 Gemini Notebook。上传 PDF、网页、视频字幕等资料后，它只根据这些资料回答问题并标注引用，还能生成音频概览和思维导图。本文介绍它适合谁、怎么用，以及免费版的额度和地区限制。
site: https://notebooklm.google.com/
category: tools
tags:
  - AI 笔记
  - 资料问答
  - 论文阅读
  - Gemini Notebook
published: 2026-12-24
updated: 2026-12-24
sources:
  - title: Gemini Notebook 帮助：产品介绍、支持地区与数据说明
    url: https://support.google.com/gemininotebook/answer/16164461?hl=en
  - title: Gemini Notebook 帮助：各套餐的用量限制
    url: https://support.google.com/gemininotebook/answer/16213268?hl=en
  - title: Gemini Notebook 帮助：支持的资料类型与导入限制
    url: https://support.google.com/gemininotebook/answer/16215270?hl=en
  - title: Gemini Notebook 帮助：创建与分享笔记本
    url: https://support.google.com/gemininotebook/answer/16206563?hl=en
  - title: Gemini Notebook 帮助：生成音频概览
    url: https://support.google.com/gemininotebook/answer/16212820?hl=en
faq:
  - q: NotebookLM 和 Gemini Notebook 是同一个产品吗？
    a: 是。产品已更名为 Gemini Notebook，打开原来的 notebooklm.google.com 会跳转到新网址 notebook.google.com。
  - q: Gemini Notebook 可以免费用吗？
    a: 可以，需要登录 Google 账号。免费版最多建 100 个笔记本，每个笔记本最多放 50 个来源。更高的额度需要订阅 Google AI 套餐，以官方页面为准。
  - q: 上传的资料会被拿去训练 AI 吗？
    a: 官方说明不会用来训练，除非你主动提交反馈。提交反馈后，相关的提问、上传内容和回答可能会被查看，涉密资料不要上传。
  - q: 中国大陆可以使用吗？
    a: 官方公布的支持国家和地区名单里目前没有中国大陆。名单会调整，使用前请到帮助页面确认。
alternatives:
  - https://metaso.cn/
  - https://www.kimi.com/
  - https://consensus.app/
---

## NotebookLM 是什么

NotebookLM 是 Google 推出的 AI 研究笔记，现在的正式名称是 Gemini Notebook。你先把资料放进一个笔记本，它再根据这些资料回答问题、写摘要和生成学习材料。

它和通用聊天助手的区别在于回答范围：答案以你上传的资料为依据，并在文中标出引用，点开就能回到原文核对。资料里没有的内容，它可能会直接说答不上来。

## 适合谁

- 要读一批论文、报告或教材，想快速找到某个结论出自哪一页的学生和研究人员。
- 需要从会议录音、访谈和多份文档里整理要点的人。
- 喜欢边走边听，想把长文档变成音频讲解的人。

如果只是想问一个常识问题，或者需要全网搜索，用通用助手或 AI 搜索更直接，可以参考 [AI 工具怎么选](/topics/ai-tools)。

## 核心功能

- **多种资料来源**：支持 PDF、Word、PowerPoint、ePub、Markdown、CSV、图片和音频，也能导入 Google 文档、网页链接和公开的 YouTube 视频。
- **带引用的问答**：可以只勾选其中几份资料提问，缩小回答的依据范围。
- **音频概览**：把资料变成两位 AI 主持人的对谈，也可以选两分钟以内的单人简报。
- **学习材料**：生成思维导图、报告、常见问题、抽认卡、测验和演示文稿，数据表格可以导出到 Google 表格。

## 怎么用

1. 登录 Google 账号，打开 Gemini Notebook，新建一个笔记本。
2. 添加资料。一个笔记本只放一个主题，不同笔记本之间的内容不能互相引用。
3. 先看自动生成的摘要，确认资料都已正确导入，再开始提问。
4. 提问时写清范围，例如“这三篇论文对样本量的说法有什么不同”，并在问题里提到资料名称。
5. 点开回答里的引用，对照原文核实，再把有用的内容存成笔记或导出。

## 限制与注意

- **单份资料的上限**：每个来源最多 50 万词，上传的文件最大 200 MB。
- **网页只导入文字**：图片、嵌入视频和子页面不会导入，付费墙后的网页也不支持。
- **YouTube 依赖字幕**：只支持公开且有字幕的视频，导入的是字幕文本；上传不到 72 小时的视频可能导入失败。
- **修改资料不会更新旧结果**：更新或删除来源后，之前生成的音频和报告不会跟着改变，需要重新生成。
- **仍然会出错**：官方提醒回答可能有误，音频概览也可能不准确。引用论文或写报告前，要回到原文确认。

带公式的扫描版 PDF 识别不理想时，可以先用 [Doc2X](/articles/doc2x) 转成 Markdown，再上传文字版。
