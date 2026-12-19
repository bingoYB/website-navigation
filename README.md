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

## 广告位

为以后的广告和付费推广预留了位置与接入点。[data/ads.json](data/ads.json) 默认是空数组，此时页面不渲染任何广告标记，也不加载广告样式和渲染代码，导出的 HTML 与未接入时一致；`npm run verify:export` 会检查导出页面中没有 `data-ad-slot`。

### 位置清单

位置在 [data/placements.ts](data/placements.ts) 登记，页面中只放一行 `<AdSlot id="…" />`（[components/AdSlot.tsx](components/AdSlot.tsx)）。

| 位置 id | 页面 | 位置 | 形态 | 接受的素材 | 尺寸与字数 |
| --- | --- | --- | --- | --- | --- |
| `home-mid` | 首页 | 常用网站之后、“按任务找工具”之前 | 横幅 | banner、network | 高 88px（≤560px 时 76px），宽度占满内容区；标题 ≤24 字，描述 ≤48 字 |
| `category-top` | 分类页 | 细分导航之后 | 推广卡片，最多 4 张 | card | 与网站卡片同尺寸；三列布局时只显示 3 张；标题 ≤16 字，描述 ≤30 字 |
| `category-inline` | 分类页 | 第 2 个分组之后 | 横幅 | banner、network | 同 `home-mid` |
| `guide-end` | 工具指南页 | “相关工具”之前 | 横幅 | banner、network | 同 `home-mid` |
| `sidebar-foot` | 全站 | 侧栏底部操作区之前，侧栏收起时隐藏 | 一行文字 | text | 高 34px；标题 ≤12 字 |
| `footer-text` | 全站 | 页脚，≤560px 时单独一行 | 文字链接 | text | 标题 ≤14 字 |
| `topic-inline`、`topic-end`、`article-inline`、`article-end` | 专题页、文章页 | 已登记，专题与文章页上线后再插入 | 横幅；`topic-end` 为推广卡片 | 同上 | 同上 |

横幅和卡片的 `image` 是 1:1 图（横幅建议 128×128，卡片 96×96），未提供时按标题首字生成图标。`/admin` 不展示广告；`profiles.plan = 'pro'` 的用户也不展示，登录用户在套餐读取完成前只保留占位、不显示内容。

### 配置素材

在 data/ads.json 中添加素材。构建时用 zod 校验（[utils/ads.ts](utils/ads.ts)），字段拼错、位置与形态不符、字数超限、id 重复或网址不是 https 都会让构建失败：

~~~json
[
  {
    "id": "acme-2027-01",
    "slot": "home-mid",
    "kind": "banner",
    "label": "广告",
    "title": "Acme 设计素材库",
    "desc": "新用户首月免费",
    "url": "https://acme.example/?utm_source=imbingo",
    "image": "/sponsors/acme.png",
    "start": "2027-01-01",
    "end": "2027-01-31",
    "weight": 2
  }
]
~~~

| 字段 | 说明 |
| --- | --- |
| `id` | 小写字母、数字和连字符，全局唯一 |
| `slot` | 位置 id，见上表 |
| `kind` | `card` 推广卡片、`banner` 横幅、`text` 文字链接、`network` 广告联盟（见下文） |
| `label` | 可见标记：`广告`、`推广` 或 `赞助` |
| `title`、`desc` | 标题和可选描述；`text` 只有标题 |
| `url` | 落地页，只接受 https |
| `image` | 可选。https 地址，或 public 下的路径（如 `/sponsors/acme.png`，自动加 basePath）。目录不要叫 ads，广告拦截器常按路径拦截 |
| `start`、`end` | 可选投放时间窗。只写日期时按北京时间整天计算，`end` 当天包含在内；也可写带时区的 ISO 时间 |
| `weight` | 可选，默认 1。同一位置有多条有效素材时按权重随机抽取，0 表示暂停 |

站点是静态导出，时间窗和权重在浏览器端判断：每次打开页面抽取一次，站内跳转时保持不变。导出的 HTML 只为构建时有效的素材预留不可见的占位框，素材在页面加载后填入，不会造成布局抖动；构建后才开始投放的素材在下次构建前会让页面下移一次。过期素材请及时从 ads.json 删除。

### 预览

~~~sh
NEXT_PUBLIC_ADS_DEMO=1 npm run dev
~~~

演示模式为每个已上线位置填充示例素材（[data/ads.demo.ts](data/ads.demo.ts)），用于检查明暗主题和移动端效果。示例素材只打包进设置了该变量的构建，`verify:export` 会检查普通构建中不含示例素材。

### 标注与链接规范

- 每条素材都显示可见标记（广告、推广或赞助）。标记是链接文字的一部分，读屏软件会一并朗读。
- 链接统一带 `rel="sponsored nofollow noopener noreferrer"`、`target="_blank"` 和 `data-ad-slot`（位置 id）。
- 推广卡片沿用网站卡片的外观，但不进入站内搜索、收藏和结构化数据。

### 隐私

- 只记录两个固定事件：`ad_view`（位置一半进入视口，每次挂载记一次）和 `ad_click`，标签只有位置 id，不含素材、网址或用户信息。与其他统计一样，浏览器启用 DNT 或 GPC 时不发送。
- 不向广告主或第三方发送用户标识：链接不追加任何用户参数，跳转和外部图片请求都不带 Referer。UTM 等参数由广告主固定写在 `url` 里。
- `kind: "network"` 只预留了类型和加载入口（[utils/adNetworks.ts](utils/adNetworks.ts)），目前没有接入任何广告联盟，也不加载第三方脚本；没有加载器的 network 素材会被跳过。接入联盟前需要补充隐私说明（Cookie、个性化广告和数据去向），按法规征得同意并遵守 DNT/GPC，并在主站根目录提供 `ads.txt`（放在 `public/ads.txt`；GitHub Pages 镜像在子路径下，`ads.txt` 只对主站有效）。

### 变现路径

| 收入来源 | 对应位置或字段 |
| --- | --- |
| 付费收录、分类推广 | `category-top` 推广卡片、`category-inline` 横幅 |
| 品牌赞助 | `home-mid`、`guide-end` 横幅，`sidebar-foot`、`footer-text` 文字赞助 |
| 广告联盟 | 横幅位置的 `network` 素材（尚未接入） |
| 会员（高级版） | `profiles.plan = 'pro'` 去广告；`favorite_limit` 扩容收藏，见[收藏上限（付费扩容）](#收藏上限付费扩容) |

## 统计与隐私

沿用百度统计。浏览器启用 DNT 或 GPC 时不加载统计脚本。新增的 navigation 事件仅使用固定标签，记录页面类型、搜索提交、提交时无本地结果和出站点击，不附带搜索文本、目标 URL 或用户标识。百度统计自身的访问数据由其脚本处理。搜索引擎偏好保存在本地，原有 Bing 联想会将输入内容发送到 Bing，失败或超时不影响本地检索。

登录后，账号邮箱和收藏保存在 Supabase，收藏只有本人可读写。未登录的访客只会向 Supabase 请求公开的导航数据，不加载登录脚本。推荐网站的内容会公开发布为 GitHub Issue，表单提示用户不要填写个人信息；人机验证由 Cloudflare Turnstile 完成。

## 联系方式

邮箱：binhdu@foxmail.com
