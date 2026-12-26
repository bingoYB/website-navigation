# 统计与隐私

本文说明网站收集哪些统计数据，以及登录、收藏和推荐网站涉及的个人数据。广告相关的隐私规则见「[广告位 · 隐私](ads.md#隐私)」。面向访客的版本是 `/about#privacy`（[app/about/page.tsx](../app/about/page.tsx)），修改数据处理方式时两处一起更新。

## 百度统计

沿用百度统计。浏览器启用 DNT 或 GPC 时不加载统计脚本。新增的 navigation 事件仅使用固定标签，记录页面类型、搜索提交、提交时无本地结果和出站点击，不附带搜索文本、目标 URL 或用户标识。页面类型标签由 [utils/events.ts](../utils/events.ts) 的 `pageLabel()` 按路由给出：`home`、`category`、`detail`（指南页）、`topic`、`article`、`personal`（`/me`）、`about`、`start`、`promote`、`ask`、`ai`。百度统计自身的访问数据由其脚本处理。搜索引擎、天色和侧栏等偏好保存在本地，原有 Bing 联想会将输入内容发送到 Bing，失败或超时不影响本地检索。

## Microsoft Clarity

热力图和操作录像，用来看页面哪里不好用。脚本由 [components/Clarity.tsx](../components/Clarity.tsx) 和 [utils/clarity.ts](../utils/clarity.ts) 手动加载，没有用 npm 包（它也只是加载同一个远程脚本）。项目 ID 是 [utils/config.ts](../utils/config.ts) 的 `clarityId`，留空就完全不加载，`/about` 也不显示对应的说明。

- 会发送：页面地址和标题、点击位置、被点击链接的完整地址、滚动、鼠标移动、浏览器和设备信息。Clarity 会写 Cookie（`_clck`、`_clsk` 等）区分访客。
- 不发送文字：`<body>` 带 `data-clarity-mask="true"`，页面文字、图片地址、链接属性和输入内容在浏览器里遮盖后才上传，不依赖 Clarity 后台的遮盖设置。不要在显示个人内容的地方加 `data-clarity-unmask`。
- **遮盖管不到被点击链接的地址**，所以收藏或最近访问里有目录以外的网址时，整个访客都不录制；登录后也不录制。目录还没加载完、分不清是不是私人网址时，先不录制。
- `/me` 和 `/admin` 不录制。直接打开时不加载脚本；从其他页面进入时停止录制，Clarity 只会收到这次打开的地址和标题，没有页面内容。
- 启用 DNT 或 GPC、自动化浏览器、本机和预览域名、存有 `stats.off` 的浏览器都不加载，规则和站内计数相同。
- 停止和恢复用的是 clarity-js 的 `stop`、`start`，官方 API 页面没有列出。2026-12-26 用线上的 0.8.82-beta 验证过，Clarity 大版本更新后要重新核对。
- 没有接入同意弹窗。按微软的说明，欧洲经济区、英国和瑞士的访问没有同意信号时功能受限。

## 站内计数

百度统计需要登录后台查看，也常被浏览器拦截，所以网站另外保存一份匿名的每日计数，用 SQL 或 `/admin?tab=stats` 查看。它与百度统计共用 [utils/events.ts](../utils/events.ts) 的 `track()`，由 [utils/stats.ts](../utils/stats.ts) 发送到 Supabase 的 `count_events()`。

数据库表 `daily_counts` 每行只有日期、指标、固定标签和当天的总数，没有单次访问的记录。日期按北京时间。

| 指标 | 标签 |
| --- | --- |
| `visitor` | `day`、`month`、`new`：本浏览器当天、当月、有史以来第一次访问；`active`、`active_month`、`active_new`：同样三种范围内第一次真正使用（打开网站、提交搜索或改动收藏） |
| `source` | 每次会话记一次来源类别，如 `direct`、`google`、`social`、`ai`、`other`。地址带 `?ref=` 或 `?utm_source=`（2 到 24 位小写字母、数字、连字符）时记为 `ref:<值>`。从本站链接打开的新标签页不算新会话 |
| `landing` | 每次会话记一次最先打开的本站页面，如 `/nav/dev`，其他地址记为 `other` |
| `page`、`click` | 页面浏览和出站点击，标签是页面类型 |
| `search`、`search_empty` | 提交搜索（`local`、`engine`，或交给 AI 助手的 `ai`）和无本地结果 |
| `ad_view`、`ad_click` | 广告位 id |
| `action` | `favorite_add`、`signup`、`submit_open`、`submit_done`、`install`、`start_open`、`promote_mail`（在 `/promote` 复制邮箱或打开邮件应用）、`ask_draw`（抽签）、`ask_picture`（把签存成图片）、`consult`（问仙人）、`consult_none`（问仙人没有合适的网站）、`consult_open`（打开问仙人给的网站）、`ai_prompt`（让 AI 帮我选）、`mcp_copy`（复制 MCP 地址）、`mcp_call`（AI 工具通过 MCP 查询目录，由 Worker 发送） |

- 不发送、不保存：搜索文本、目标网址、来源网址，以及任何用户、设备或会话标识。
- 「第一次」由浏览器判断：localStorage 的 `stats.v1` 只存最近一次访问和最近一次使用的日期，sessionStorage 的 `stats.session` 只标记本次会话已经记过来源。清除浏览器数据后会重新算作新访客。
- 只统计真人：自动化浏览器不计；出现指针、触摸、按键、滚动，或页面连续可见 5 秒之后，才写入日期并发送。
- 不统计：启用 DNT 或 GPC 的浏览器、本机和预览域名（`*.workers.dev`、`*.pages.dev`）、存有 `stats.off` 的浏览器。`/admin` 确认管理员身份后会写入 `stats.off`；想恢复统计，删除这一项。
- 发送失败时丢弃，不重试，页面不受影响。迁移执行前接口返回 404，属于这种情况。
- 请求和其他 Supabase 请求一样，会让 Supabase 看到访客的 IP；计数函数不读取、不保存 IP。
- 接口对匿名访客开放，数字可能被人为刷高，只适合看趋势。函数只接受白名单里的标签；`landing` 的详情页和 `source` 的 `ref:` 每天各最多约 200 种，超出的记为 `other`。
- 新增页面类型、动作或广告位时，要用新的迁移更新 `count_events()` 的白名单，否则数据库会忽略新标签。

## 本地保存与账号

「最近访问」记录从本站打开的最近 12 个网站的网址和名称，只写入本浏览器的 localStorage（`recent.v1`），登录后也不会上传，不产生统计事件，可以在搜索框下方、`⌘K` 面板或 `/me` 里清空。实现在 [utils/recent.ts](../utils/recent.ts)。

问路签当天最后抽到的签号写在 localStorage 的 `ask.v1`，只有日期和号码，第二天不再使用，也不会上传。统计只记抽签的次数，不记抽到哪一支。

登录后，账号邮箱和收藏保存在 Supabase，收藏只有本人可读写。自定义收藏属于个人数据，不产生任何带内容的统计事件。未登录的访客只会向 Supabase 请求公开的导航数据，不加载登录脚本。推荐网站的内容会公开发布为 GitHub Issue，表单提示用户不要填写个人信息；人机验证由 Cloudflare Turnstile 完成。

## AI 功能

| 场景 | 内容去了哪里 | 我们保存什么 |
| --- | --- | --- |
| 问仙人 | 访客提问时，问题经 Worker 发给 Cloudflare Workers AI 的两个模型：一个算向量，一个从候选网站里挑选并写理由 | 当天的提问次数和用量。问题和回答都不保存，也不写日志 |
| 交给秘塔、Kimi、ChatGPT | 打开对方网站，地址里带上访客输入的文字，之后按对方的规则处理 | 只记一次固定标签（`search` 的 `ai`） |
| AI 程序通过 `/mcp` 查询 | 查询词由 Worker 在目录里查找，不发给第三方 | 只记一次 `mcp_call` |

- 问仙人的问题只存在于处理请求的内存里。代码不能把它写进存储、日志或错误信息；模型报错时的文字可能引用原文，所以只记错误码（[worker/consultant.ts](../worker/consultant.ts)）。单元测试会检查这一点。
- 存储里有目录网站的向量，键是网站自己的名称和介绍，不含访客的内容。
- [Workers AI 的数据说明](https://developers.cloudflare.com/workers-ai/platform/data-usage/)（2026-12-25 查阅）：标准推理不保留输入和输出，法律和安全方面有少数例外；不用客户内容训练模型；会保留大小、token 数、时间等运行数据。两个模型的页面都标明由 Cloudflare 托管、零数据保留。换模型时要重新核对。
- Worker 开着运行日志（`observability`），每次请求会记下地址、方法、请求头和状态码，请求头里可能有访客 IP，最多保留 7 天。请求正文和返回内容不在日志里。
- 限流按 IP 计数（IPv6 按 /64 网段），由 Cloudflare 的限流绑定处理，我们不保存 IP。
