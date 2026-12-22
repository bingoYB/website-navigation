# 统计与隐私

本文说明网站收集哪些统计数据，以及登录、收藏和推荐网站涉及的个人数据。广告相关的隐私规则见「[广告位 · 隐私](ads.md#隐私)」。面向访客的版本是 `/about#privacy`（[app/about/page.tsx](../app/about/page.tsx)），修改数据处理方式时两处一起更新。

沿用百度统计。浏览器启用 DNT 或 GPC 时不加载统计脚本。新增的 navigation 事件仅使用固定标签，记录页面类型、搜索提交、提交时无本地结果和出站点击，不附带搜索文本、目标 URL 或用户标识。页面类型标签由 [utils/events.ts](../utils/events.ts) 的 `pageLabel()` 按路由给出：`home`、`category`、`detail`（指南页）、`topic`、`article`、`personal`（`/me`）、`about`。百度统计自身的访问数据由其脚本处理。搜索引擎、天色和侧栏等偏好保存在本地，原有 Bing 联想会将输入内容发送到 Bing，失败或超时不影响本地检索。

「最近访问」记录从本站打开的最近 12 个网站的网址和名称，只写入本浏览器的 localStorage（`recent.v1`），登录后也不会上传，不产生统计事件，可以在搜索框下方、`⌘K` 面板或 `/me` 里清空。实现在 [utils/recent.ts](../utils/recent.ts)。

登录后，账号邮箱和收藏保存在 Supabase，收藏只有本人可读写。自定义收藏属于个人数据，不产生任何带内容的统计事件。未登录的访客只会向 Supabase 请求公开的导航数据，不加载登录脚本。推荐网站的内容会公开发布为 GitHub Issue，表单提示用户不要填写个人信息；人机验证由 Cloudflare Turnstile 完成。
