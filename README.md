# 仙人指路

一个中文网址导航站：按分类查找实用网站，按任务选择工具，查看操作步骤和官方说明。

访问：[nav.imbingo.top](https://nav.imbingo.top/)。另有一个 GitHub Pages 镜像 [bingoyb.github.io/website-navigation](https://bingoyb.github.io/website-navigation/)，和主站一起从 `main` 分支发布。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/home-dark.webp">
  <img alt="仙人指路首页：左侧是分类导航，山水背景上是时钟、搜索框和常用网站，下面是按分类排列的全站目录" src=".github/readme/home-light.webp">
</picture>

## 功能

- **两级目录**：7 个固定的顶层分类（工具、开发、设计、知识、资讯、生活、娱乐），每个分类下按分组列出网站，分组有固定锚点，可以直接分享链接。
- **首页目录**：7 个分类在首页一屏屏排开，点分组标签就地切换，不用进入分类页。
- **站内搜索**：检索整个目录和自己的自定义收藏；也可以切换百度、必应、Google、GitHub、知乎或哔哩哔哩直接搜索，搜索引擎偏好保存在本地。
- **快速查找**：在任何页面按 `⌘K`（Windows 为 `Ctrl K`）打开，查找网站、分类和常用操作；首页、分类页和 `/me` 按 `/` 直接聚焦页内的搜索框。
- **最近访问**：记住最近打开的 12 个网站，显示在搜索框、快速查找和 `/me`，只保存在本浏览器，可以随时清空。
- **收藏**：未登录时收藏保存在浏览器本地，用邮箱登录后同步到账号。`/me` 个人空间按分组列出全部收藏，可以搜索、筛选和整理。
- **收藏目录之外的网址**：任意 http/https 网址都可以加入收藏，这类自定义收藏只有自己可见，也可以一键推荐收录。
- **工具指南**：常用工具按任务写成问答式指南，说明能做什么、怎么操作，并链接到能核实的官方资料。
- **专题与文章**：专题围绕一个场景介绍一组网站，文章介绍单个网站并列出依据的官方资料；宽屏下侧边有跟随滚动的目录。
- **网站图标**：每个网站显示自己的图标，图标文件由本站托管，页面不从其他网站或图标服务加载图片。
- **失效巡检**：每天自动检查所有网址，3 次无法访问、期间没有恢复正常的网站自动标记失效，恢复后自动取消。
- **推荐网站**：在站内填写表单即可推荐，无需 GitHub 账号。
- **天色**：每个页面都以一幅山水开篇，分类页的山水染成该分类的颜色。山水有晨曦、白昼、暮色、夜色四种天色，默认跟随本地时间变化，也可以固定一种；夜色同时是全站的深色主题。月相按当天日期计算，首页还有当天的节气诗句和季节飘落物。选择保存在本地，动态效果可以在「显示设置」里减少。
- **关于本站**：`/about` 说明收录方式、巡检、广告和隐私，页脚列出分类、站内页面和友情链接。
- **移动端**：窄屏下导航收进侧滑菜单，页面布局适配手机。

## 快速开始

~~~sh
nvm use
npm ci
npm run dev
~~~

使用 Node 22（见 [.nvmrc](.nvmrc)）。开发服务器启动后打开 http://localhost:3000 。

新克隆的仓库不需要任何配置就能运行，连接的是线上的数据：

- 页面先用仓库里的目录快照 [data/catalog.json](data/catalog.json) 渲染，浏览器再从线上 Supabase 项目的公开只读接口 `nav_tree()` 拉取最新目录替换。`npm run build` 前也会从这里拉取快照，拉取失败时沿用仓库里的快照。
- [utils/config.ts](utils/config.ts) 里写着线上项目的地址和 publishable key（公开密钥，本来就随页面发给每个访客）。登录和收藏也连接这个线上项目：在本地登录用的就是线上网站的账号，收藏的增删会直接写入线上数据库。
- 推荐网站表单提交到 `/api/submit`，它是 Cloudflare Pages Function，`npm run dev` 下没有这个接口。在构建产物上运行它的方法见「[数据库变更](handbook/backend.md#数据库变更)」。
- 要连接自己的 Supabase 项目或本地栈，设置 `NEXT_PUBLIC_SUPABASE_URL` 和 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`。页面和快照拉取脚本都读取这两个变量。数据库结构在 [supabase/migrations](supabase/migrations)，种子数据在 [supabase/seed.sql](supabase/seed.sql)。

常用命令：

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 拉取最新目录快照（有变化时更新 `data/catalog.json`），再把整站静态导出到 `docs/` |
| `npm start` | 在 3009 端口预览 `docs/` |
| `npm run verify:export` | 离线检查导出产物 |
| `npm run lint` | ESLint 检查 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm test` | Jest 单元测试 |
| `npm run catalog:pull` | 从 Supabase 拉取目录快照到 `data/catalog.json` |
| `npm run icons:fetch` | 为还没有图标的网站抓取图标，`-- --host <域名>` 只抓一个，`-- --all` 全部重抓 |
| `npm run check:links` | 查看重复网址，`-- --online` 联网检查链接 |

提交前执行 `npm run lint`、`npm run typecheck` 和 `npm test -- --runInBand`。

## 工作原理

网站使用 Next.js 16 App Router、React 19 和 Zustand 5，整站静态导出。导航数据以 Supabase 为准，管理员在管理后台增删改网站。GitHub Actions 每天把数据库快照提交到 `data/catalog.json`，同时为新网站抓取图标存进 `public/icons`；提交到 main 后 Cloudflare Pages 重新构建并发布。访客打开页面时先看到构建时的快照，浏览器随后从 Supabase 的公开只读接口拉取最新目录，所以后台的修改刷新即可看到。另一个工作流每天检查所有网址，把多次无法访问的网站标记为失效。

~~~mermaid
flowchart LR
  admin["管理后台"] -->|增删改网站| db[("Supabase<br/>导航数据")]
  db -->|"每天同步<br/>catalog-sync.yml"| snap["data/catalog.json<br/>public/icons"]
  snap -->|提交到 main| build["Cloudflare Pages 构建<br/>Next.js 静态导出"]
  build --> site["nav.imbingo.top"]
  site --> browser["访客浏览器"]
  db -->|"nav_tree() 公开只读<br/>刷新最新目录"| browser
  check["失效巡检<br/>site-check.yml 每天"] -->|标记或恢复失效| db
~~~

## 目录结构

| 目录 | 内容 |
| --- | --- |
| `app/` | 页面与路由：首页、分类页、工具指南、专题、文章、`/about`、`/me`、`/admin`、sitemap、robots |
| `components/` | 页面组件：侧栏布局、搜索、收藏、推荐表单、管理后台、广告位，以及共用的表单组件 `form.tsx`、`Select.tsx`、`Confirm.tsx` |
| `content/` | 专题和文章的 Markdown 源文件 |
| `data/` | 目录快照、两级分类表、工具指南、内容加载、广告配置、友情链接、图标清单 |
| `functions/` | Cloudflare Pages Functions：推荐网站接口 `/api/submit` |
| `handbook/` | 维护文档，见下文「[文档](#文档)」 |
| `public/` | 静态资源，包括自托管的网站图标 `public/icons` 和标题字体 `public/fonts`（思源宋体子集，SIL OFL 1.1） |
| `scripts/` | 快照拉取、图标抓取、字体子集化、失效巡检、导出校验、分类迁移生成和初始化脚本 |
| `service/` | 搜索联想请求 |
| `state/` | Zustand 状态，包括浏览器端的实时目录 |
| `styles/` | 样式表 |
| `supabase/` | 数据库迁移、种子数据和本地栈配置 |
| `tests/` | Jest 单元测试 |
| `utils/` | 公共函数：配置、搜索、收藏、统计事件、SEO、广告校验等 |
| `.github/` | GitHub Actions 工作流（快照同步、失效巡检、GitHub Pages 发布）、Issue 表单、README 截图 |

`docs/` 是构建输出目录，已加入忽略规则，不提交。

## 文档

| 文档 | 内容 |
| --- | --- |
| [发布与构建](handbook/deployment.md) | 发布分支，Cloudflare Pages 与 GitHub Pages 的设置，两种路径的构建与校验 |
| [导航目录](handbook/catalog.md) | 导航数据与快照，两级分类的结构和约定，网站图标，失效巡检 |
| [后端](handbook/backend.md) | Supabase 与 Pages Functions 总览，收藏上限，我的收藏，推荐网站，管理后台，数据库变更 |
| [路由、搜索引擎与内容](handbook/seo-and-content.md) | 路由与收录，答案引擎优化，专题与文章的字段、写作规范和校验 |
| [广告位](handbook/ads.md) | 位置清单，素材配置，预览，标注规范，隐私，变现路径 |
| [统计与隐私](handbook/privacy.md) | 统计事件和个人数据的完整说明 |
| [2026-12 两级分类上线记录](handbook/history/2026-12-taxonomy-rollout.md) | 2026-12-20 已执行的迁移、上线顺序、回滚方法和本地验证命令 |

## 参与

- **推荐网站**：在网站侧栏点「推荐网站」填写表单，无需 GitHub 账号；也可以用 GitHub 上的 [推荐网站 Issue 表单](https://github.com/bingoYB/website-navigation/issues/new?template=site-submission.yml)。两种方式都会公开为 GitHub Issue，请不要填写个人信息。
- **报告问题**：网址失效、信息有误或页面出错，请[新建 Issue](https://github.com/bingoYB/website-navigation/issues/new)，也可以发邮件（见「联系方式」）。

## 隐私

- 使用百度统计；浏览器启用 DNT 或 GPC 时不加载统计脚本。站内事件只用固定标签，不附带搜索文本、目标网址或用户标识。
- 未登录的访客只向 Supabase 请求公开的导航数据，不加载登录脚本。登录后账号邮箱和收藏保存在 Supabase，收藏只有本人可读写。
- 「最近访问」只保存在本浏览器，不上传。
- 搜索联想会把输入内容发送到 Bing；推荐网站的内容会公开发布为 GitHub Issue。

完整说明见「[统计与隐私](handbook/privacy.md)」。

## 联系方式

邮箱：binhdu@foxmail.com
