# website-navigation

个人网址导航，使用 Next.js 16 App Router、React 19 和 Zustand 5。

- [Cloudflare Pages](https://nav.imbingo.top/)
- [GitHub Pages](https://bingoyb.github.io/website-navigation/)

## 发布分支

主站从 main 自动发布到 Cloudflare Pages。GitHub Pages 保留原有 master 分支发布权限，两个站点的版本可能不同。

| 平台 | 构建路径 | 发布方式 |
| --- | --- | --- |
| Cloudflare Pages | 网站根目录 | Git 集成，生产分支为 main |
| GitHub Pages | /website-navigation | 仅 master 通过 GitHub Actions 发布 |

路径差异由 NEXT_PUBLIC_BASE_PATH 构建参数控制。页面中的静态资源统一通过 assetPath 生成路径，CSS 图片由 Next.js 打包。

GitHub Actions 会在 PR、main 和 master 更新时验证两种路径的完整构建。docs 是导出目录，已加入忽略规则；生成文件无需提交。原 cloud-page、nextjs-version 分支保留历史，不再用于日常发布，旧的强推 master 工作流已停用。

### 平台设置

Cloudflare Pages：

- 生产分支：main
- 构建命令：npm test -- --runInBand && npm run build && npm run export && npm run verify:export
- 构建输出目录：docs
- NEXT_PUBLIC_BASE_PATH 留空
- [functions](functions) 目录自动部署为 Pages Functions（`/api/submit`）
- 变量：SUPABASE_URL、SUPABASE_PUBLISHABLE_KEY、TURNSTILE_SITE_KEY（明文），GITHUB_TOKEN、TURNSTILE_SECRET_KEY（密钥），由 `node scripts/setup-secrets.mjs` 写入

GitHub Pages：

- 静态镜像没有 Functions，推荐网站请求发往主站 `https://nav.imbingo.top/api/submit`
- Settings → Pages → Source：GitHub Actions
- 工作流：[deploy-pages.yml](.github/workflows/deploy-pages.yml)
- 工作流读取 Pages 配置提供的路径前缀，无需手动提交构建产物或同步发布分支

## 本地开发与验证

~~~sh
nvm use
npm ci
npm run dev
~~~

使用 Node 22。提交前执行 `npm run lint`、`npm run typecheck` 和 `npm test -- --runInBand`。Next.js 在 `npm run build` 时直接导出到 docs，原有 `npm run export` 作为旧 Cloudflare 构建命令的兼容入口，只检查已有产物。根路径构建后可通过 `npm start` 在 3009 端口预览。

Cloudflare 根路径构建：

~~~sh
npm run build
npm run verify:export
~~~

GitHub Pages 路径构建：

~~~sh
NEXT_PUBLIC_BASE_PATH=/website-navigation npm run build
NEXT_PUBLIC_BASE_PATH=/website-navigation npm run verify:export
~~~

修改 NEXT_PUBLIC_BASE_PATH 后，需要重新构建。两个平台的构建产物各自生成，不要复用不同路径的导出文件。

## 路由与搜索引擎

保留首页和 `/nav/study`、`/nav/life`、`/nav/films`、`/nav/tools`。卡片仍直达官网，带「指南」的条目还可以打开 `/tools/[slug]`。在 [data/guides.ts](data/guides.ts) 维护稳定的 slug、匹配域名、主题和使用建议。已发布的 slug 请保持不变。

两站的 canonical、Open Graph、sitemap 和 robots 默认指向 Cloudflare 主站。换域名时在两套构建与校验环境中统一设置 `SITE_URL` 为主站源地址（不含路径）。GitHub Pages 的 `NEXT_PUBLIC_BASE_PATH` 仅用于实际访问路径。

### 答案引擎优化（AEO）

在 `data/guides.ts` 中为每个任务写一个具体问题（`question`），用一两句话说明工具能做什么、如何操作和预期结果（`answer`）。将容易出错的步骤放在 `tip`，用 `source` 和 `sourceTitle` 链接到能核实该功能的官方资料。功能变化时同步复核答案和来源。

首页按任务链接到全部指南。分类介绍、答案和出处直接写入静态 HTML。页面正文、摘要和 JSON-LD 共用数据。构建后运行 `npm run verify:export`，离线检查首页问题与详情页的对应关系、分类锚点、官方链接和主站规范地址。检查不验证外部页面的可用性或事实准确性。

发布后用 Search Console 检查主站网址的抓取与索引状态，并检查 CDN 是否误拦 Googlebot 或 OAI-SearchBot。可参考 [Google AI 搜索功能说明](https://developers.google.com/search/docs/appearance/ai-features) 和 [OpenAI 爬虫说明](https://developers.openai.com/api/docs/bots)。

## 后端：Supabase + Cloudflare Pages Functions

| 功能 | 实现 | 位置 |
| --- | --- | --- |
| 导航数据 | Supabase Postgres（categories → site_groups → sites），匿名只读 | [supabase/migrations](supabase/migrations) |
| 登录 | Supabase Auth 邮箱 + 密码（已关闭邮件验证，注册即登录） | [components/Account.tsx](components/Account.tsx) |
| 私人收藏 | favorites 表 + RLS，仅本人可读写；数据库触发器限制条数，默认 30 | [components/Favorites.tsx](components/Favorites.tsx) |
| 推荐网站 | Pages Function 校验 Turnstile 后创建 GitHub Issue（标签 site-submission），GitHub 发邮件通知 | [functions/api/submit.ts](functions/api/submit.ts) |

Supabase 项目：`krrmxshtpajvvpuxddvw`（新加坡）。数据库密码保存在本机钥匙串 `supabase-website-navigation-db`，忘记可在 Supabase 控制台重置。

### 导航数据

数据以 Supabase 为准。在 Supabase 控制台的 Table Editor 编辑 `sites`（`group_id` 指向分组，`sort` 控制顺序，`disabled` 标记失效）。

- 页面先用构建时的快照 [data/catalog.json](data/catalog.json) 渲染，浏览器再从 `nav_tree()` 拉取最新数据替换，所以改完刷新即可看到。
- `npm run build` 前会自动拉取最新快照，拉取失败时沿用仓库里的快照，构建不依赖数据库在线。
- [catalog-sync.yml](.github/workflows/catalog-sync.yml) 每天把数据库快照提交回 main，同时保持免费项目活跃（Supabase 免费项目闲置 7 天会暂停）。
- 新增「分类」（categories）需要重新构建才会生成对应页面；新增分组或网站不需要。
- 运行 `npm run check:links` 查看重复网址，`npm run check:links -- --online` 联网检查链接。

### 收藏上限（付费扩容）

每个用户在 `profiles` 表有 `plan` 和 `favorite_limit`（默认 `free` / 30）。用户只能读取自己的记录，不能修改。给某个用户扩容：

~~~sql
update public.profiles
set plan = 'pro', favorite_limit = 200
where id = (select id from auth.users where email = 'user@example.com');
~~~

未登录时收藏只保存在浏览器本地；首次登录会把本地收藏（最多到上限）同步到账号。

### 推荐网站

站内「推荐网站」提交后，Pages Function 会：校验 Turnstile → 检查是否已收录或已有人推荐 → 按 IP 每小时限 5 次 → 以「网站自荐｜名称」创建 Issue。也可以直接用 [Issue 表单](.github/ISSUE_TEMPLATE/site-submission.yml)。两种方式的 Issue 正文结构相同。

首次启用需要写入密钥（GitHub token 与 Turnstile），在本机运行：

~~~sh
node scripts/setup-secrets.mjs
~~~

脚本会提示你粘贴一个 fine-grained token（仓库只选本仓库，权限 Issues: Read and write），自动创建 Turnstile 组件，并把变量写入 Cloudflare Pages 的生产和预览环境，不在屏幕或磁盘上留下密钥。

### 数据库变更

在 `supabase/migrations` 新增迁移（`npx supabase migration new <name>`）。本地开发可运行 `npx supabase start` 启动本地栈，`npx supabase db reset` 会按迁移和 [seed.sql](supabase/seed.sql) 重建数据。推送到线上：

~~~sh
npx supabase db push --remote=krrmxshtpajvvpuxddvw --dry-run
npx supabase db push --remote=krrmxshtpajvvpuxddvw
~~~

数据库直连地址只有 IPv6。网络不支持 IPv6 时，`db push` 会连接失败，可改用 Supabase 控制台的 SQL Editor 执行迁移内容。

本地联调前端时，用以下变量指向本地栈（值来自 `npx supabase status`）：

~~~sh
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<本地 publishable key> npm run dev
~~~

Pages Function 需用 `npx wrangler pages dev docs` 在构建产物上运行，本地变量写在被忽略的 `.dev.vars`。Turnstile 可用官方测试密钥。

## 统计与隐私

沿用百度统计。浏览器启用 DNT 或 GPC 时不加载统计脚本。新增的 navigation 事件仅使用固定标签，记录页面类型、搜索提交、提交时无本地结果和出站点击，不附带搜索文本、目标 URL 或用户标识。百度统计自身的访问数据由其脚本处理。搜索引擎偏好保存在本地，原有 Bing 联想会将输入内容发送到 Bing，失败或超时不影响本地检索。

登录后，账号邮箱和收藏保存在 Supabase，收藏只有本人可读写。未登录的访客只会向 Supabase 请求公开的导航数据，不加载登录脚本。推荐网站的内容会公开发布为 GitHub Issue，表单提示用户不要填写个人信息；人机验证由 Cloudflare Turnstile 完成。

## 联系方式

邮箱：binhdu@foxmail.com
