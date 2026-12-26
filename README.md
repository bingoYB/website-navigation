<div align="center">

<img src="public/brand/mountain.svg" alt="" width="96" height="96">

# 仙人指路

开源可自部署的导航站

[![Validate](https://github.com/bingoYB/website-navigation/actions/workflows/validate.yml/badge.svg)](https://github.com/bingoYB/website-navigation/actions/workflows/validate.yml)
[![Stars](https://img.shields.io/github/stars/bingoYB/website-navigation?style=flat)](https://github.com/bingoYB/website-navigation)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org/)
[![Node 22](https://img.shields.io/badge/Node-22-5FA04E?logo=nodedotjs&logoColor=white)](.nvmrc)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

**简体中文** · [English](README.en.md)

[在线访问](https://nav.imbingo.top/) · [快速开始](#快速开始) · [自部署](#自部署) · [文档](#文档) · [参与贡献](#参与贡献)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/home-dark.webp">
  <img alt="仙人指路首页：左侧是分类导航，山水背景上是时钟、搜索框和常用网站，下面是按分类排列的全站目录" src=".github/readme/home-light.webp">
</picture>

仙人指路是一个中文网址导航站，按 7 个分类收录 700 多个实用网站，带站内搜索、个人收藏、管理后台和失效巡检。页面是静态导出的，数据和账号放在 Supabase，可以部署到自己的 Cloudflare Workers。

## 目录

- [功能](#功能)
- [技术栈](#技术栈)
- [快速开始](#快速开始)
- [自部署](#自部署)
- [配置](#配置)
- [工作原理](#工作原理)
- [项目结构](#项目结构)
- [文档](#文档)
- [参与贡献](#参与贡献)
- [隐私](#隐私)
- [许可证](#许可证)
- [联系方式](#联系方式)

## 功能

**查找**

- **两级目录**：工具、开发、设计、知识、资讯、生活、娱乐 7 个分类，每类再分组。分组有固定锚点，可以直接分享链接。
- **搜索**：检索整个目录和自己的自定义收藏，可以直接说想办的事，比如「把图片背景去掉」；也可以切换到百度、必应、Google、GitHub、知乎、哔哩哔哩，或者带着问题去问秘塔、Kimi、ChatGPT。
- **问仙人**：说一件想办的事，由 AI 从目录里挑几个网站并说明理由。只在 Cloudflare Workers AI 的免费额度内使用，每天有次数上限。
- **让 AI 帮我选**：在分类页和专题页，把一组网站连同你的问题带给 AI 助手。
- **在 AI 里用**：提供只读的 [MCP](https://nav.imbingo.top/ai) 地址，Claude、Cursor 等程序可以直接查目录。
- **快速查找**：任何页面按 `⌘K`（Windows 为 `Ctrl K`）查找网站、分类和常用操作；首页、分类页和 `/me` 按 `/` 聚焦页内搜索框。
- **最近访问**：记住最近打开的 12 个网站，只保存在本浏览器。

**收藏**

- **本地或同步**：未登录时收藏保存在浏览器，用邮箱登录后同步到账号。
- **任意网址**：目录之外的 http/https 网址也能收藏，只有自己可见，还可以一键推荐收录。
- **个人空间**：`/me` 按分组列出全部收藏，支持搜索、筛选和整理。

**内容**

- **工具指南**：按任务写成问答，说明能做什么、怎么操作，并附官方资料链接。
- **专题与文章**：专题围绕一个场景介绍一组网站，文章介绍单个网站并列出依据。用 Markdown 编写。
- **问路签**：在 [/ask](https://nav.imbingo.top/ask) 摇出一支签，得一句古诗文、一句闲话和一个可以去的网站，还能存成图片。

**运营**

- **管理后台**：`/admin` 管理网站、分组和用户，改动刷新即可看到。
- **失效巡检**：每天检查所有网址，累计 3 次无法访问、期间没有恢复的网站自动标记失效，恢复后自动取消。
- **推荐网站**：访客在站内填写表单即可推荐，内容会创建为 GitHub Issue。
- **图标自托管**：自动抓取网站图标并随站点发布，页面不从其他网站加载图片。
- **搜索引擎优化**：静态 HTML、JSON-LD、sitemap 和 canonical，构建后自动校验。

**外观**

- **山水天色**：晨曦、白昼、暮色、夜色四种天色随本地时间变化，也可以固定一种；夜色就是深色主题。首页还有月相、节气诗句和季节飘落物，动态效果可以减少。
- **起始页**：[/start](https://nav.imbingo.top/start) 列出各浏览器把它设为起始页的步骤，也可以安装成应用。
- **移动端**：窄屏下导航收进侧滑菜单。

## 技术栈

| 部分 | 使用 |
| --- | --- |
| 前端 | Next.js 16（App Router，静态导出）、React 19、Zustand 5、TypeScript |
| 数据与账号 | Supabase（Postgres、Auth、行级安全策略） |
| 托管与接口 | Cloudflare Workers（静态资源 + 接口）、Turnstile |
| 自动化 | GitHub Actions：目录同步、失效巡检、构建校验 |
| 测试 | Jest、Testing Library |

## 快速开始

需要 Node 22（见 [.nvmrc](.nvmrc)）。

~~~sh
git clone https://github.com/bingoYB/website-navigation.git
cd website-navigation
npm ci
npm run dev
~~~

打开 http://localhost:3000 。不需要任何配置就能运行。

> [!NOTE]
> 默认连接的是 nav.imbingo.top 的线上数据库：在本地登录用的是线上网站的账号，收藏的增删会写入线上。要连接自己的数据库，见「[配置](#配置)」。

`npm run dev` 不包含推荐网站接口 `/api/submit`，在本地运行它的方法见「[数据库变更](handbook/backend.md#数据库变更)」。

### 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 拉取最新目录快照（有变化时更新 `data/catalog.json`），再静态导出到 `docs/` |
| `npm start` | 在 3009 端口预览 `docs/` |
| `npm run verify:export` | 离线检查导出产物 |
| `npm run worker:dev` | 在本地 Workers 运行时里预览构建产物和推荐接口，先执行 `npm run build` |
| `npm run lint` | ESLint 检查 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm test` | Jest 单元测试 |
| `npm run catalog:pull` | 从 Supabase 拉取目录快照到 `data/catalog.json` |
| `npm run icons:fetch` | 为还没有图标的网站抓取图标；`-- --host <域名>` 只抓一个，`-- --all` 全部重抓 |
| `npm run check:links` | 查看重复网址；`-- --online` 联网检查链接 |

## 自部署

需要 GitHub、[Supabase](https://supabase.com/) 和 [Cloudflare](https://www.cloudflare.com/) 账号。先 fork 本仓库并克隆到本地，执行 `npm ci`。

### 1. 创建数据库

在 Supabase 新建项目，然后建表并导入初始目录：

~~~sh
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase db push --remote --include-seed
~~~

种子数据包含 7 个分类和 170 多个网站，之后可以在管理后台增删。连接失败时见「[数据库变更](handbook/backend.md#数据库变更)」。

在 Supabase 控制台的 Authentication → URL Configuration 把 Site URL 设为你的域名，验证邮件和重置密码邮件会跳回这里。

### 2. 换成自己的配置

有些值写在源码里，需要在 fork 中修改：

| 文件 | 修改内容 | 不改的后果 |
| --- | --- | --- |
| [utils/config.ts](utils/config.ts) | Supabase 地址、publishable key、`repoUrl` | 页面、目录同步和巡检仍连接原站的数据库 |
| [wrangler.jsonc](wrangler.jsonc) | `vars` 中接收推荐的仓库、Supabase 地址和 publishable key | 推荐会提交到原站仓库，查重查的是原站目录 |
| [components/Analytics.tsx](components/Analytics.tsx) | 百度统计 ID；不需要统计就从 [app/layout.tsx](app/layout.tsx) 移除 `<Analytics />` | 访问数据计入原站的统计 |
| [utils/config.ts](utils/config.ts) | `clarityId`：Microsoft Clarity 项目 ID，也可以用环境变量 `NEXT_PUBLIC_CLARITY_ID` 设置；留空则不加载 | 热力图和录像计入原站的项目 |
| [scripts/setup-secrets.mjs](scripts/setup-secrets.mjs) | `domains` 中的域名 | 人机验证不认你的域名 |
| [data/links.ts](data/links.ts)、[components/Layout/index.tsx](components/Layout/index.tsx)、[.github/ISSUE_TEMPLATE/config.yml](.github/ISSUE_TEMPLATE/config.yml) | 友情链接、作者、仓库和站点链接 | 链接指向原站 |

站名「仙人指路」出现在 `app/`、`components/`、`utils/seo.ts` 等处，Logo 和分享图在 [public/brand](public/brand)，请换成自己的。`/about` 页的隐私说明也要按你的实际情况修改。

### 3. 部署到 Cloudflare Workers

在 Cloudflare 控制台的 Workers & Pages 新建 Worker，选择导入 Git 仓库，连接你的 fork：

| 设置 | 值 |
| --- | --- |
| 生产分支 | `main` |
| 构建命令 | `npm run build && npm run verify:export` |
| 部署命令 | `npx wrangler deploy` |
| 构建变量 `SITE_URL` | 你的站点地址，例如 `https://nav.example.com` |

静态目录、404 页面和 `/api/submit` 接口都写在 [wrangler.jsonc](wrangler.jsonc)，不需要在控制台设置。部署后先得到一个 `workers.dev` 地址；要用自己的域名，在 Worker 的 Settings → Domains & Routes 添加，域名的 DNS 必须托管在 Cloudflare；已有同名 DNS 记录时要先删除。

### 4. 启用推荐网站（可选）

fork 默认关闭 Issues，先在仓库的 Settings 中打开，再运行：

~~~sh
npx wrangler login
CLOUDFLARE_ACCOUNT_ID=your-account-id node scripts/setup-secrets.mjs
~~~

脚本会提示粘贴一个 GitHub fine-grained token，创建 Turnstile 组件，并把密钥写入 Cloudflare。跳过这一步时，站内表单停用，访客仍可通过 GitHub Issue 推荐。

### 5. 启用管理后台和定时任务

先在你的站点上注册自己的账号，再运行：

~~~sh
npx supabase login
gh auth login
SUPABASE_PROJECT_REF=your-project-ref \
GITHUB_REPO=you/website-navigation \
node scripts/setup-admin.mjs
~~~

脚本把该账号设为管理员，并把巡检需要的 `SUPABASE_SECRET_KEY` 写入 GitHub Actions。之后打开 `/admin` 管理网站。

fork 的定时工作流默认不运行，在仓库的 Actions 页启用「Sync catalog snapshot」和「Check site links」。

### 部署到其他平台

`docs/` 是纯静态文件，可以放到任何静态托管。没有 Worker 时，站内推荐表单、问仙人和 MCP 接口不可用，其余功能照常。部署在子路径下时，构建和校验都要设置 `NEXT_PUBLIC_BASE_PATH`，例如 `/website-navigation`。

## 配置

构建变量：

| 变量 | 说明 | 默认值 |
| --- | --- | --- |
| `SITE_URL` | canonical、sitemap 和分享信息使用的站点地址，构建和校验时都要设置 | `https://nav.imbingo.top` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目地址 | `utils/config.ts` 中的值 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key，公开密钥 | `utils/config.ts` 中的值 |
| `NEXT_PUBLIC_BASE_PATH` | 部署子路径 | 空 |
| `NEXT_PUBLIC_API_BASE` | 推荐网站接口所在的源，接口与页面不同源时设置 | 空（同源） |

GitHub Actions 的工作流只读取 `utils/config.ts`，所以自部署时请直接改这个文件；环境变量适合在本地临时切换数据库。

Worker 变量。前三个由第 4 步的脚本写入，后三个在 [wrangler.jsonc](wrangler.jsonc) 的 `vars` 里修改；在控制台修改的普通变量会被下次部署覆盖：

| 变量 | 说明 |
| --- | --- |
| `GITHUB_TOKEN` | 密钥，fine-grained token，权限 Issues: Read and write |
| `TURNSTILE_SECRET_KEY` | 密钥，Turnstile 服务端密钥 |
| `TURNSTILE_SITE_KEY` | Turnstile 站点密钥 |
| `GITHUB_REPO` | 接收推荐的仓库，默认 `bingoYB/website-navigation` |
| `SUPABASE_URL`、`SUPABASE_PUBLISHABLE_KEY` | 用于检查网站是否已收录 |

## 工作原理

导航数据以 Supabase 为准，管理员在后台增删改。访客打开页面时先看到构建时的快照，浏览器随后从公开只读接口 `nav_tree()` 拉取最新目录，所以后台的修改不用等重新构建。GitHub Actions 每天把数据库快照和新网站的图标提交到 `main`，Cloudflare 随之重新构建并发布。数据库连不上时，构建沿用仓库里的快照。

~~~mermaid
flowchart LR
  admin["管理后台"] -->|增删改网站| db[("Supabase<br/>导航数据")]
  db -->|"每天同步<br/>catalog-sync.yml"| snap["data/catalog.json<br/>public/icons"]
  snap -->|提交到 main| build["Cloudflare 构建<br/>Next.js 静态导出"]
  build --> site["静态站点"]
  site --> browser["访客浏览器"]
  db -->|"nav_tree() 公开只读<br/>刷新最新目录"| browser
  check["失效巡检<br/>site-check.yml 每天"] -->|标记或恢复失效| db
~~~

## 项目结构

| 目录 | 内容 |
| --- | --- |
| `app/` | 页面与路由：首页、分类页、工具指南、专题、文章、`/about`、`/me`、`/admin`、sitemap、robots |
| `components/` | 页面组件：侧栏布局、搜索、收藏、推荐表单、管理后台、广告位和共用表单组件 |
| `content/` | 专题和文章的 Markdown 源文件 |
| `data/` | 目录快照、两级分类表、工具指南、广告配置、友情链接、图标清单 |
| `handbook/` | 维护文档 |
| `public/` | 静态资源，包括网站图标和标题字体 |
| `scripts/` | 快照拉取、图标抓取、失效巡检、导出校验和初始化脚本 |
| `service/` | 搜索联想请求 |
| `state/` | Zustand 状态，包括浏览器端的实时目录 |
| `styles/` | 样式表 |
| `supabase/` | 数据库迁移、种子数据和本地栈配置 |
| `tests/` | Jest 单元测试 |
| `utils/` | 公共函数：配置、搜索、收藏、统计事件、SEO、广告校验等 |
| `worker/` | Cloudflare Worker：推荐网站接口 `/api/submit`、问仙人 `/api/consult`、MCP 接口 `/mcp` |

`docs/` 是构建输出目录，不提交；项目文档在 `handbook/`。

## 文档

| 文档 | 内容 |
| --- | --- |
| [发布与构建](handbook/deployment.md) | 发布分支，Cloudflare 的设置，本地构建与校验 |
| [导航目录](handbook/catalog.md) | 导航数据与快照，两级分类的结构和约定，网站图标，失效巡检 |
| [后端](handbook/backend.md) | Supabase 与 Cloudflare Worker，收藏上限，推荐网站，管理后台，数据库变更 |
| [路由、搜索引擎与内容](handbook/seo-and-content.md) | 路由与收录，答案引擎优化，专题与文章的字段、写作规范和校验 |
| [广告位](handbook/ads.md) | 位置清单，素材配置，预览，标注规范，隐私 |
| [统计与隐私](handbook/privacy.md) | 统计事件和个人数据的完整说明 |
| [2026-12 两级分类上线记录](handbook/history/2026-12-taxonomy-rollout.md) | 已执行的迁移、上线顺序、回滚方法和本地验证命令 |

## 参与贡献

- **推荐网站**：在[网站](https://nav.imbingo.top/)侧栏点「推荐网站」，或填写 [Issue 表单](https://github.com/bingoYB/website-navigation/issues/new?template=site-submission.yml)。不用表单时，标题写「网站自荐｜网站名称」，正文按[表单的字段](.github/ISSUE_TEMPLATE/site-submission.yml)填写。这些方式都会公开为 GitHub Issue，请不要填写个人信息。
- **点个 ⭐ Star**：知道这个项目的人还不多。Star 越多越容易被看到，这里收录的网站也能多一些曝光。点不点都不影响收录。
- **报告问题**：网址失效、信息有误或页面出错，请[新建 Issue](https://github.com/bingoYB/website-navigation/issues/new)。
- **提交代码**：从 `main` 建分支，改完向 `main` 发 Pull Request。较大的改动请先开 Issue 讨论。提交前运行：

~~~sh
npm run lint
npm run typecheck
npm test -- --runInBand
~~~

网站数据以数据库为准，请不要直接改 `data/catalog.json`，它会被每日同步覆盖。

## 隐私

以下是 nav.imbingo.top 的做法：

- 使用百度统计，另外在 Supabase 保存匿名的每日总数（访客、来源类别、最先打开的页面、点击和搜索次数等），不保存单次访问记录。事件只用固定标签，不附带搜索文本、目标网址或用户标识。
- 使用 Microsoft Clarity 看热力图和操作录像。页面文字和输入内容遮盖后才发送；登录后，或收藏、最近访问里有目录以外的网址时不录制。详见 [handbook/privacy.md](handbook/privacy.md)。
- 不想被统计，启用浏览器的 DNT 或 GPC 即可，所有统计都会停用。
- 未登录的访客只向 Supabase 请求公开的导航数据。登录后账号邮箱和收藏保存在 Supabase，收藏只有本人可读写。
- 「最近访问」只保存在本浏览器，不上传。
- 搜索联想会把输入内容发送到 Bing；推荐网站的内容会公开发布为 GitHub Issue。
- 问仙人只在访客提问时把问题发给 Cloudflare Workers AI，不保存、不写日志；带着问题去问其他 AI 时，会打开对方的网站并带上输入的文字。

完整说明见「[统计与隐私](handbook/privacy.md)」。

## 许可证

代码使用 [MIT 许可证](LICENSE)。站名「仙人指路」、Logo 和分享图（[public/brand](public/brand)）不在授权范围内，自部署时请换成自己的。

第三方素材按各自的条款使用：标题字体是思源宋体的子集，使用 [SIL OFL 1.1](public/fonts/OFL.txt)；收录网站的图标和商标归各网站所有，仅用于标识对应链接。

## 联系方式

邮箱：binhdu@foxmail.com
