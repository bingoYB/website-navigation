---
title: AI 工具怎么选：问答、搜索、配图、编程与本地模型
description: 日常问答用通用助手，查资料用带出处的 AI 搜索，做图表和演示、写代码、在自己电脑上跑模型又各有专门的工具。这份清单按任务整理常用的 AI 工具，写明每个适合做什么、免费版能用到什么程度，以及使用前要注意的限制。
category: tools
updated: 2026-12-24
sections:
  - heading: 日常问答和写作
    intro: 通用助手的能力大体重合，先挑一个访问方便的用熟，遇到短板再换。
    sites:
      - url: https://chatgpt.com/
        note: 免费版能联网搜索、分析文件和生成图片，日常文字对话不限条数；读文件、生成图片等工具各有用量上限，部分地区会显示广告。
      - url: https://claude.ai/
        note: 免费版可以联网搜索、创建文件和运行代码，用量按每 5 小时和每周两级限制；Claude Code 等功能需要付费套餐。
      - url: https://gemini.google.com/
        note: 适合已经在用 Google 账号的人；用量按问题复杂度、所用模型和对话长度折算，每 5 小时刷新，另有每周上限。
      - url: https://www.deepseek.com/
        note: 网页对话提供深度思考和智能搜索，也开放 API；模型是开源的，需要时可以另找平台或在本地运行。
      - url: https://www.kimi.com/
        note: 适合读长文档：官网标明支持 100 万 Token 的上下文，也能输入图片和视频。
      - url: https://www.doubao.com/
        note: 中文写作、翻译、编程问答和图片视频生成都在一个入口，适合不想在多个工具之间切换的人；生成视频需要登录。
  - heading: 搜索和读资料
    intro: 需要核对出处时，用会标明来源的工具，不要只看通用助手给出的结论。
    sites:
      - url: https://www.perplexity.ai/
        note: 联网搜索后给出带编号引用的回答，点编号就能回到原网页，适合需要逐条核对的问题。
      - url: https://metaso.cn/
        note: 没有广告的中文 AI 搜索，也可以上传文件后提问，适合查中文资料。
      - url: https://consensus.app/
        note: 只在学术文献里找答案，适合查某个说法有没有研究支持；英文界面，免费账户每月用量有限。
      - url: https://notebooklm.google.com/
        note: 现已更名 Gemini Notebook，只根据你上传的资料回答并标注引用；免费版每个笔记本最多放 50 个来源，部分地区不能使用。
  - heading: 把文字变成图表和演示
    sites:
      - url: https://www.napkin.ai/
        note: 粘贴一段文字就能生成流程图、思维导图和信息图，改好后导出 PPT、PNG、PDF 或 SVG，适合给文章和汇报配图。
      - url: https://gamma.app/
        note: 输入主题生成整套演示文稿，可以导出 PDF 和 PPTX；免费账户只在注册时送一次额度，用完不会自动恢复，导出的文件带水印。
  - heading: 写代码
    sites:
      - url: https://github.com/features/copilot
        note: 免费版每月有 2,000 次代码补全，支持 VS Code、JetBrains、Xcode 等编辑器，适合先体验 AI 补全的人。
      - url: https://claude.com/product/claude-code
        note: 能读懂整个代码库、直接改文件并运行命令，有终端、编辑器插件、桌面和网页等入口；多数入口需要付费订阅或 API 账户。
      - url: https://www.trae.cn/
        note: 中文界面的 AI 编程工具，有桌面端和网页端；官方说明代码默认保存在本地，建立索引时可能临时上传，处理后删除明文。
  - heading: 在自己的电脑上运行模型
    intro: 资料不方便传到云端，或者想离线使用时，可以把开源模型下载到本机。
    sites:
      - url: https://ollama.com/
        note: 用命令行或桌面应用运行开源模型，支持 macOS、Windows 和 Linux；它也提供云端模型，要求数据不出本机时记得选本地模型。
      - url: https://lmstudio.ai/
        note: 图形界面更适合新手，下载模型后可以完全离线使用；官方建议至少 16 GB 内存，Mac 需要 Apple 芯片。
faq:
  - q: 刚开始用 AI，先选哪一个？
    a: 先选一个能稳定访问的通用助手，用它处理一周的真实任务，例如改邮件、总结文档。需要核对出处时再加一个 AI 搜索，不必一开始就付费。
  - q: AI 给出的答案可以直接引用吗？
    a: 不建议。先打开它标注的来源，确认原文确实这样写，再核对数字、日期和人名。没有给出来源的结论，要另外查证后再用。
  - q: 不想把文件上传到云端，怎么用 AI？
    a: 用 Ollama 或 LM Studio 把开源模型下载到自己的电脑上运行。首次下载模型需要联网，之后可以离线使用，效果和速度取决于电脑的内存与显卡。
  - q: 这些工具在哪里都能用吗？
    a: 不是。海外服务各有支持的国家和地区名单，例如 Gemini Notebook 的官方名单里目前没有中国大陆。注册前先到官网确认。
---

## 按任务选，不按排名选

- **改文章、写邮件、问常识**：任选一个通用助手。同一个问题可以问两个工具，答案不一致的地方就是需要核实的地方。
- **写报告、做调研**：先用 Perplexity 或秘塔 AI 搜索找到来源，再把选好的资料放进 [NotebookLM](/articles/notebooklm) 集中提问。
- **读论文**：Consensus 适合找文献，具体的 PDF 可以先用 [Doc2X](/articles/doc2x) 转成文字再整理。
- **做汇报**：文字已经写好，用 Napkin AI 配图；只有一个主题，用 Gamma 先出一版，再逐页改。
- **写代码**：只想要补全，从 GitHub Copilot 免费版开始；想把整件任务交出去，再试 Claude Code 或 Trae。

## 使用前确认三件事

1. **额度**：免费额度和价格调整频繁，注册或付费前以官网页面为准。
2. **隐私**：不要把合同、证件、客户资料和密钥发给云端服务，确实需要处理时改用本地模型。
3. **责任**：AI 会写出看起来合理但并不正确的内容。对外发布、提交作业或做决定之前，关键事实要自己核对一遍。
