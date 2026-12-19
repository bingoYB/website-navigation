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

## 专题与文章

专题（`/topics/[slug]`）围绕一个场景介绍一组网站，文章（`/articles/[slug]`）介绍单个网站，索引页分别是 `/topics` 和 `/articles`。两类页面都在构建时生成静态 HTML，内容放在仓库里：

~~~text
content/
  topics/<slug>.md     专题
  articles/<slug>.md   文章
~~~

文件名就是 slug，只能用小写字母、数字和连字符，发布后不要改。加载、校验和渲染集中在 [data/content.ts](data/content.ts)，页面只依赖它的导出，以后把内容迁到私有仓库或 Supabase 时只需替换这一处。构建时用 gray-matter 解析 frontmatter、marked 渲染正文、zod 校验字段，字段写错或缺失会让构建失败并指出文件。

### 专题字段

| 字段 | 说明 |
| --- | --- |
| `title` | 标题，也是页面 h1 |
| `description` | 80–160 字，既是 meta description，也是页面首段 |
| `category` | 可选，顶层分类 id（如 `tools`、`study`），用于分类页的「相关专题」；id 不存在时忽略 |
| `updated` | 更新日期，`YYYY-MM-DD` |
| `sections` | `[{ heading, intro?, sites: [{ url, note }] }]`；`note` 用一句话写适合什么场景、有什么限制 |
| `faq` | 可选，`[{ q, a }]` |
| `related` | 可选，相关专题的 slug；同分类的专题会自动补充 |

正文 Markdown 可选，显示在网站列表之后、常见问题之前，适合写选型建议。

### 文章字段

| 字段 | 说明 |
| --- | --- |
| `title` | 标题，也是页面 h1 |
| `description` | 80–160 字，同上 |
| `site` | 主站点网址 |
| `category` | 可选，同上 |
| `tags` | 标签列表 |
| `published` / `updated` | 发布、更新日期 |
| `sources` | `[{ title, url }]`，能核实文中事实的官方资料，至少 1 条，必须是 https |
| `faq` | 可选，`[{ q, a }]` |
| `alternatives` | 可选，同类网站的网址 |

正文建议按「是什么 / 适合谁 / 核心功能 / 怎么用 / 限制与注意」组织。标题从 `##` 开始，正文出现一级标题会让构建失败；常见问题写在 `faq` 里，不要在正文重复。网站在 [data/guides.ts](data/guides.ts) 有指南时，文章和指南页会互相链接。

### 引用目录中的网站

`sites[].url`、`site` 和 `alternatives` 都要指向公开目录里的网站。匹配按域名进行，忽略协议和 `www.`；同一域名有多个条目时按路径区分。网站名称和简介以目录为准。目录可以在线修改，所以引用失效不会让构建失败：

- 引用的网站不在目录中或已标记失效：跳过该条，并输出警告。
- 专题的有效网站少于 3 个，或文章的主站点不在目录中：该页不生成。
- 文章的主站点只是被标记失效：照常生成，显示「暂时失效」，不提供出站链接。

构建日志中以 `[content]` 开头的警告就是这类情况，需要修改内容或目录。

### 写作规范

沿用上面 AEO 小节的要求：答案先行，`description` 直接说明这是什么、适合谁；专题的「快速结论」由每个网站的 `note` 生成。功能、额度、价格和限制都要先到官方页面核实，拿不准的不写，也不要照搬官网宣传语；文章在 `sources` 里列出依据。免费额度和价格变化快，正文写明「以官网页面为准」，复核后更新 `updated`。

正文里以 `/` 开头的站内链接和图片会自动加上路径前缀，外部链接会加上 `target="_blank" rel="nofollow noopener noreferrer"` 和出站统计标记。不要在正文里手写 HTML 链接，否则 GitHub Pages 路径构建会缺少前缀。

### 站内入口与校验

侧栏有「专题」「文章」入口；首页有「专题与文章」区块；分类页有同分类专题时显示「相关专题」；有文章的网站卡片显示「介绍」。sitemap 收录四类路由，专题和文章带 `lastModified`。统计的 page_view 新增 `topic`、`article` 两个固定标签。

`npm test` 覆盖 frontmatter 校验、站点匹配与失效回退、slug 唯一性。`npm run verify:export` 额外检查新页面的 canonical 与 sitemap、唯一 h1、面包屑、JSON-LD 与正文一致（专题 `ItemList` 与网站列表、FAQ、文章日期与标签）、文章 citation 为 https 且在页面可见，以及索引页是否列出全部已导出的页面。

## 后端：Supabase + Cloudflare Pages Functions

| 功能 | 实现 | 位置 |
| --- | --- | --- |
| 导航数据 | Supabase Postgres（categories → site_groups → sites），匿名只读 | [supabase/migrations](supabase/migrations) |
| 登录 | Supabase Auth 邮箱 + 密码（已关闭邮件验证，注册即登录） | [components/Account.tsx](components/Account.tsx) |
| 私人收藏 | favorites 表 + RLS，仅本人可读写；数据库触发器限制条数，默认 30 | [components/Favorites.tsx](components/Favorites.tsx) |
| 推荐网站 | Pages Function 校验 Turnstile 后创建 GitHub Issue（标签 site-submission），GitHub 发邮件通知 | [functions/api/submit.ts](functions/api/submit.ts) |
| 失效巡检 | GitHub Actions 每天检查所有网址，连续 3 次无法访问自动标记失效，恢复后自动取消 | [scripts/check-sites.mjs](scripts/check-sites.mjs) |
| 管理后台 | `/admin`（不公开、不收录）：网站搜索、多维筛选、批量删除；用户套餐、上限、封禁、删除 | [components/Admin.tsx](components/Admin.tsx) |

Supabase 项目：`krrmxshtpajvvpuxddvw`（新加坡）。数据库密码保存在本机钥匙串 `supabase-website-navigation-db`，忘记可在 Supabase 控制台重置。

### 导航数据

数据以 Supabase 为准。日常在 [管理后台](https://nav.imbingo.top/admin) 增删改网站；批量调整分组或排序时，也可以在 Supabase 控制台的 Table Editor 直接编辑 `sites`（`group_id` 指向分组，`sort` 控制顺序，`disabled` 标记失效）。

- 页面先用构建时的快照 [data/catalog.json](data/catalog.json) 渲染，浏览器再从 `nav_tree()` 拉取最新数据替换，所以改完刷新即可看到。
- `npm run build` 前会自动拉取最新快照，拉取失败时沿用仓库里的快照，构建不依赖数据库在线。
- [catalog-sync.yml](.github/workflows/catalog-sync.yml) 每天把数据库快照提交回 main，同时保持免费项目活跃（Supabase 免费项目闲置 7 天会暂停）。
- 新增「分类」（categories）需要重新构建才会生成对应页面；新增分组或网站不需要。
- 运行 `npm run check:links` 查看重复网址，`npm run check:links -- --online` 联网检查链接。

### 收藏上限（付费扩容）

每个用户在 `profiles` 表有 `plan` 和 `favorite_limit`（默认 `free` / 30）。用户只能读取自己的记录，不能修改。在管理后台「用户管理」里勾选用户即可修改套餐和上限，也可以直接执行 SQL：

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

### 失效巡检

[site-check.yml](.github/workflows/site-check.yml) 每天 08:37（北京时间）运行 [scripts/check-sites.mjs](scripts/check-sites.mjs)，结果写入 `sites` 的 `check_status`、`check_detail`、`checked_at`、`fail_count`：

| 结果 | 判定 | 处理 |
| --- | --- | --- |
| 正常 | 2xx/3xx | 清零失败次数；若之前被巡检标记失效，自动恢复 |
| 需复核 | 401/403/429/503、超时、连接被重置、证书链不完整 | 只记录，不标记失效（多为反爬或海外访问受限） |
| 无法访问 | 域名不存在、拒绝连接、证书过期或不匹配、404/410、其他 5xx | 连续 3 次后自动标记失效（`disabled_reason = 'auto'`） |

有网站被自动标记时，工作流会开一个带 `link-check` 标签的 Issue，你会收到邮件。手动标记失效的网站（`disabled_reason = 'manual'`）不会被巡检自动恢复。本机试运行（不写入）：`node scripts/check-sites.mjs --dry-run`。

### 管理后台

`/admin` 只是一个静态页面外壳，数据读写全部由 Supabase 校验：`profiles.is_admin = true` 的账号才能修改网站、查看和管理用户（RLS 策略 + 仅管理员可调用的 `admin_*` 函数）。页面带 `noindex`，不进站点地图。

- 网站管理：按名称、网址、简介、标签搜索；按分类、分组、展示状态、巡检结果筛选；批量标记失效、恢复、删除；新增和编辑网站。改动即时生效（页面实时读取数据库），静态快照在次日同步。
- 用户管理：按邮箱搜索，按套餐、状态筛选；批量修改套餐和收藏上限、封禁（同时注销已登录会话）、解封、删除（收藏一并删除）。管理员账号不能被封禁或删除。

首次启用：先在网站上注册自己的账号，再在本机运行（需已 `npx supabase login` 和 `gh auth login`）：

~~~sh
node scripts/setup-admin.mjs
~~~

脚本会把你的账号设为管理员，新建一个专用的 Supabase secret key（`github_site_check`）并直接写入 GitHub Actions secret `SUPABASE_SECRET_KEY`，最后触发一次巡检。密钥不会显示或落盘，可随时在 Supabase 控制台单独吊销。之后增加管理员：

~~~sql
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'someone@example.com');
~~~

### 数据库变更

在 `supabase/migrations` 新增迁移（`npx supabase migration new <name>`）。本地开发可运行 `npx supabase start` 启动本地栈，`npx supabase db reset` 会按迁移和 [seed.sql](supabase/seed.sql) 重建数据。推送到线上：

~~~sh
npx supabase db push --remote=krrmxshtpajvvpuxddvw --dry-run
npx supabase db push --remote=krrmxshtpajvvpuxddvw
~~~

数据库直连地址只有 IPv6。网络不支持 IPv6 时，`db push` 会连接失败，可改用 Supabase 控制台的 SQL Editor 执行迁移内容，或调用 Management API `POST /v1/projects/{ref}/database/migrations`（之后把本地迁移文件名的时间戳改成线上记录的版本号）。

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
