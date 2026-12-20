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

| 路由 | 页面 | 收录 |
| --- | --- | --- |
| `/` | 首页 | 是 |
| `/nav/<分类>` | 分类页，固定 7 个：`tools`、`dev`、`design`、`study`、`news`、`life`、`films`。其中 `study`、`life`、`films`、`tools` 是原有地址，`dev`、`design`、`news` 在两级分类上线后新增 | 是 |
| `/tools/[slug]` | 工具指南 | 是 |
| `/topics`、`/topics/[slug]` | 专题（见「专题与文章」） | 是 |
| `/articles`、`/articles/[slug]` | 文章 | 是 |
| `/me` | 我的收藏（见「我的收藏」） | 否，`noindex` |
| `/admin` | 管理后台 | 否，`noindex` |

分类页内的分组锚点是 `/nav/<分类>#<分组标识>`，旧的 `#<分类>-<序号>` 锚点会在浏览器里跳到对应分组的新位置（见下文「两级分类」）。侧栏按路由高亮（[utils/railCurrent.ts](utils/railCurrent.ts)）：指南页高亮「工具」，`/admin` 不高亮任何项。

卡片仍直达官网，带「指南」的条目还可以打开 `/tools/[slug]`。在 [data/guides.ts](data/guides.ts) 维护稳定的 slug、匹配域名、主题和使用建议。已发布的 slug 请保持不变。指南按域名在全部分类（含隐藏的 often）里找网站；网站被删除或标记失效时，构建跳过这条指南并输出 `[guides]` 警告，不会失败。全部指南都失效时，`/tools/` 下只导出一个 404 占位页 `_none`（与专题、文章的空集合做法相同），`verify:export` 照常通过。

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

侧栏有「专题」「文章」入口；首页有「专题与文章」区块；分类页有同分类专题时显示「相关专题」；有文章的网站卡片显示「介绍」。sitemap 收录四类路由，专题和文章带 `lastModified`。统计的 page_view 新增 `topic`、`article` 两个固定标签（完整标签见「统计与隐私」）。

`npm test` 覆盖 frontmatter 校验、站点匹配与失效回退、slug 唯一性。`npm run verify:export` 额外检查新页面的 canonical 与 sitemap、唯一 h1、面包屑、JSON-LD 与正文一致（专题 `ItemList` 与网站列表、FAQ、文章日期与标签）、文章 citation 为 https 且在页面可见，以及索引页是否列出全部已导出的页面。

## 后端：Supabase + Cloudflare Pages Functions

| 功能 | 实现 | 位置 |
| --- | --- | --- |
| 导航数据 | Supabase Postgres（categories → site_groups → sites），匿名只读 | [supabase/migrations](supabase/migrations) |
| 登录 | Supabase Auth 邮箱 + 密码（已关闭邮件验证，注册即登录） | [components/Account.tsx](components/Account.tsx) |
| 私人收藏 | favorites 表 + RLS，仅本人可读写；数据库触发器限制条数，默认 30；`/me` 页面管理（不公开、不收录） | [components/Favorites.tsx](components/Favorites.tsx)、[components/PersonalSpace.tsx](components/PersonalSpace.tsx) |
| 推荐网站 | Pages Function 校验 Turnstile 后创建 GitHub Issue（标签 site-submission），GitHub 发邮件通知 | [functions/api/submit.ts](functions/api/submit.ts) |
| 失效巡检 | GitHub Actions 每天检查所有网址，连续 3 次无法访问自动标记失效，恢复后自动取消 | [scripts/check-sites.mjs](scripts/check-sites.mjs) |
| 网站图标 | GitHub Actions 每天为新网站抓取图标，重新编码为 WebP 后随站点发布，页面不加载外部图片 | [scripts/fetch-icons.mjs](scripts/fetch-icons.mjs) |
| 管理后台 | `/admin`（不公开、不收录）：网站搜索、多维筛选、批量删除；用户套餐、上限、封禁、删除 | [components/Admin.tsx](components/Admin.tsx) |

Supabase 项目：`krrmxshtpajvvpuxddvw`（新加坡）。数据库密码保存在本机钥匙串 `supabase-website-navigation-db`，忘记可在 Supabase 控制台重置。

### 导航数据

数据以 Supabase 为准。日常在 [管理后台](https://nav.imbingo.top/admin) 增删改网站；批量调整分组或排序时，也可以在 Supabase 控制台的 Table Editor 直接编辑 `sites`（`group_id` 指向分组，`sort` 控制顺序，`disabled` 标记失效）。

- 页面先用构建时的快照 [data/catalog.json](data/catalog.json) 渲染，浏览器再从 `nav_tree()` 拉取最新数据替换，所以改完刷新即可看到。
- `npm run build` 前会自动拉取最新快照，拉取失败时沿用仓库里的快照，构建不依赖数据库在线。
- [catalog-sync.yml](.github/workflows/catalog-sync.yml) 每天把数据库快照提交回 main，同时保持免费项目活跃（Supabase 免费项目闲置 7 天会暂停）。
- 顶层分类固定（见下文「两级分类」）；新增分组或网站不需要重新构建。
- 运行 `npm run check:links` 查看重复网址，`npm run check:links -- --online` 联网检查链接。

#### 两级分类

目录是「顶层分类 → 分组 → 网站」两级结构：

| 层级 | 表 | 说明 |
| --- | --- | --- |
| 顶层分类 | `categories` | `id` 即页面地址 `/nav/<id>`，永久不变；`description` 是页面简介和 meta description，写清收录范围，可以点名代表网站 |
| 分组 | `site_groups` | `slug` 是页内锚点 `/nav/<id>#<slug>`，同一分类内唯一，只能用小写字母、数字和连字符；`description` 显示在分组标题下，可留空 |

顶层分类固定为 7 个，顺序即侧栏顺序：

| id | 标题 | 收录范围 |
| --- | --- | --- |
| `tools` | 工具 | 帮所有人把一件具体的事做完 |
| `dev` | 开发 | 写代码、建站、运维的人用的 |
| `design` | 设计 | 做视觉与创意的人用的 |
| `study` | 知识 | 为了系统地学会或查明一件事 |
| `news` | 资讯 | 为了知道正在发生什么 |
| `life` | 生活 | 过日子要办的事 |
| `films` | 娱乐 | 消遣放松 |

`study`、`films` 沿用原有的网址，所以 id 与标题字面不一致。隐藏分类 `often` 是首页的默认常用，不在侧栏显示。

约定：

- 顶层只有这 7 个：不增、不减、不改名，id 永久不变。
- 归类先看受众：给开发者用的归「开发」，给设计与创作者用的归「设计」。再看目的：为了学会归「知识」，为了了解动态归「资讯」，过日子用的归「生活」，消遣用的归「娱乐」。都不是就归「工具」。一个网站只属于一个分组。
- 新建分组：至少有 3 个网站，并且能用一个明确的任务或对象命名；不够时先放进最接近的分组。
- 拆分分组：超过约 30 个网站、并且有清晰的子类时再拆。
- 分组 `slug` 发布后不改、不复用；标题可以微调。
- 每个顶层分类最多 12 个分组。
- 跨领域的主题（如 AI）用专题聚合，不新增顶层。目前三个分类下各有一个 slug 为 `ai` 的分组：「工具」下是对话、写作、翻译、搜索类助手，「开发」下是编程助手、模型平台与 API，「设计」下是图像、视频、音乐生成。

分组词表（只创建有网站的分组）：

| 分类 | 分组（`slug`） |
| --- | --- |
| 工具 | AI 助手 `ai`、办公协作 `office`、文档转换 `convert`、图片处理 `image`、音视频处理 `media`、文本数据 `text`、网盘传输 `files`、网络与隐私 `network`、软件插件 `software`、导航索引 `directory` |
| 开发 | 社区 `community`、前端 `frontend`、后端与云 `backend`、AI 开发 `ai`、文档教程 `docs`、开源项目 `opensource`、算法面试 `interview`、开发工具 `devtools` |
| 设计 | 灵感参考 `inspiration`、图标插画 `icons`、字体 `fonts`、配色 `color`、图库素材 `assets`、AI 创作 `ai`、设计工具 `design-tools` |
| 知识 | 课程 `courses`、书籍阅读 `books`、语言 `language`、数学科学 `science`、百科科普 `knowledge`、打字练习 `typing` |
| 资讯 | 热榜聚合 `trending`、综合新闻 `general`、科技互联网 `tech`、财经 `finance`、社区论坛 `community`、博客周刊 `blogs` |
| 生活 | 购物优惠 `shopping`、出行 `travel`、健康 `health`、生活服务 `services` |
| 娱乐 | 影视 `video`、动漫 `anime`、音乐 `music`、游戏 `games`、有趣 `fun` |

分组简介和每个网站的归属在 [scripts/taxonomy-v2.json](scripts/taxonomy-v2.json)。

- 还没有网站的分组暂不创建，收录对应网站时按词表的 slug 新建：design/fonts、design/ai、study/language、news/general、news/community、life/travel。
- 初始词表里有几个分组不足 3 个网站，先保留；「至少 3 个」适用于以后新建的分组。

[data/taxonomy.ts](data/taxonomy.ts) 有三张表：

- 顶层分类，推荐网站的分类选项也取自这里。
- 与 HamHome 插件预设分类的对应表，供插件联动和书签导入使用。通用预设里「工作与效率 › 设计资源」归设计，「生活与兴趣 › 娱乐」归娱乐。
- 旧锚点表 `legacyAnchors`：旧的 `#<分类>-<序号>` 锚点跳到分组的新位置，包括换了分类页的分组，例如旧「生活」页的「有趣」跳到 `/nav/films#fun`。

维护分组：在管理后台「网站管理」选中分类后可「新增分组」，选中分组后可「编辑分组」（标题、标识、简介、排序）。也可以执行 SQL：

~~~sql
update public.site_groups
set description = '网络检测、临时邮箱、临时手机号接码和不追踪的搜索引擎。'
where category_id = 'tools' and slug = 'network';
~~~

已发布的分组标识不要随意修改，否则外部链接无法定位到该分组。

分类调整的数据迁移由脚本生成：修改 `scripts/taxonomy-v2.json` 后运行 `node scripts/taxonomy-sql.mjs seed > supabase/seed.sql` 重新生成种子数据；`migration`、`legacy`、`tree`、`report` 子命令分别输出数据迁移、旧结构种子、迁移后的目录树和「旧位置 → 新位置」清单。已经在线上执行过的迁移文件不要再改，新的调整另写迁移。

本地验证迁移（需 Docker）：

~~~sh
node scripts/taxonomy-sql.mjs legacy > /tmp/legacy.sql
npx supabase db reset --no-seed --version 20261218060000   # 旧结构
docker exec -i supabase_db_website-navigation psql -U postgres < /tmp/legacy.sql
npx supabase migration up                                 # 收藏分组、分组结构、分类数据三个迁移
docker exec -i supabase_db_website-navigation psql -U postgres -Atc "select nav_tree()" > /tmp/migrated.json
npx supabase db reset                                     # 全新库 + 新 seed
docker exec -i supabase_db_website-navigation psql -U postgres -Atc "select nav_tree()" > /tmp/seeded.json
cmp /tmp/migrated.json /tmp/seeded.json
~~~

#### 两级分类的迁移

两个迁移：[20261219090000_site_group_slugs.sql](supabase/migrations/20261219090000_site_group_slugs.sql)（结构：分组 `slug`、`description`，`nav_tree()` 返回这两个字段）和 [20261219090100_taxonomy_v2.sql](supabase/migrations/20261219090100_taxonomy_v2.sql)（数据：新建分类与分组，按网址把网站移到新分组，删除迁空的旧分组）。数据迁移按网址匹配、不改网站 id、可重复执行；映射表里没有的网站（迁移文件生成之后在后台新增的）留在原分组，原分组排到新分组之后，上线后在后台手动归类。上线顺序和回滚见「上线与回滚」。

### 网站图标

网站卡片显示各网站自己的图标，图标文件全部放在本站 [public/icons](public/icons)（`<域名>.webp`，96×96），页面不会从其他网站或图标服务加载图片，访客的浏览记录不会因此外泄。没有图标的网站仍显示首字母色块，少数常用网站另有手绘标志作为后备。

- [scripts/fetch-icons.mjs](scripts/fetch-icons.mjs)（`npm run icons:fetch`）读取 [data/catalog.json](data/catalog.json)，按顺序尝试：后台「图标」字段、网页声明的图标（apple-touch-icon、带尺寸的 icon、Web App Manifest）、站点根目录的 `/apple-touch-icon.png` 和 `/favicon.ico`，前面全部失败时才查询公共图标服务。取第一个短边不小于 48px 的图标，没有就取不小于 32px 的最大者，更小的记为未命中（首字母色块比放大的 16px 图标好看）。
- 所有图标都由脚本重新编码为 WebP，不保存原文件，也不保存 SVG（同源 SVG 打开后可以执行脚本）。透明图标裁边后居中缩放到 64×64，接近白色的图标加深色底；不透明图标铺满。
- [data/icons.json](data/icons.json) 列出有图标文件的域名，页面据此决定是否显示图片；[data/icon-sources.json](data/icon-sources.json) 记录每个域名选用的来源、尺寸、日期，或未命中的原因，页面不读取。
- [catalog-sync.yml](.github/workflows/catalog-sync.yml) 每天同步快照后，为还没有图标的新网站抓取图标，和快照一起提交；未命中的网站 7 天后重试。图标步骤失败不影响快照提交。
- 后台「图标」字段可选，填写后作为首选来源（太小或打不开时自动换下一个来源）；修改后次日同步时重新抓取。
- 浏览器缓存图标文件一周（[public/_headers](public/_headers)，Cloudflare Pages 读取），重新抓取的图标最晚一周后对老访客生效。

单独重新抓取某个网站（域名小写、不带 `www.`，可重复 `--host`），或全部重新抓取：

~~~sh
npm run icons:fetch -- --host github.com
npm run icons:fetch -- --all
~~~

部分国内网站或有反爬验证的网站在海外或本机网络下可能抓取失败，记为未命中，不做绕过。

图标版权归各网站所有，本站仅用于标识对应链接。

### 收藏上限（付费扩容）

每个用户在 `profiles` 表有 `plan` 和 `favorite_limit`（默认 `free` / 30）。用户只能读取自己的记录，不能修改。在管理后台「用户管理」里勾选用户即可修改套餐和上限，也可以直接执行 SQL：

~~~sql
update public.profiles
set plan = 'pro', favorite_limit = 200
where id = (select id from auth.users where email = 'user@example.com');
~~~

未登录时收藏只保存在浏览器本地；首次登录会把本地收藏（最多到上限）同步到账号。

### 我的收藏

`/me` 是个人空间（静态外壳，数据在浏览器加载，`noindex`，不进站点地图）：按分组列出全部收藏，支持搜索、按「全部 / 站内收录 / 自定义」筛选；「整理」模式下可上移、下移、编辑、删除（可撤销）。首页「常用网站」只展示前 16 个，超出时链接到 `/me`。

- 添加网站：`/me` 和首页「常用网站」标题栏都有入口，可以收藏目录之外的任意 http/https 网址（规则同 `siteSchema`）。按规范化网址去重；网址已在公开目录（含隐藏的 often 分类）时直接采用目录数据。
- 自定义：不落库，由「规范化网址是否在公开目录里」推导。自定义条目在卡片和全局搜索结果里带小锁角标（仅自己可见），全局搜索会一并检索本人的自定义收藏；分类页只展示公开目录。自定义条目可以一键「推荐收录」，打开推荐表单并预填。
- 分组：`favorites.category_id` 引用公开目录的顶层分类（可空，分类删除后置空），选项是目录里全部公开的顶层分类（`listed !== false`，两级分类上线后为 7 个）；新加入的站内网站默认归入目录里第一个包含它的分类。未登录时分组随本地收藏保存。
- 兼容：线上未执行 [favorite_categories 迁移](supabase/migrations/20261219031000_favorite_categories.sql) 时，读取会退回不带分组的查询，页面隐藏分组选项，其余功能照常（上线见「上线与回滚」）。
- `/me` 不展示广告，统计的 page_view 标签为 `personal`。
- 纯函数在 [utils/favorites.ts](utils/favorites.ts)，有单元测试。页面结构预留了「插件书签」标签页的位置（见 `PersonalSpace` 的 `views`）。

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

### 上线与回滚

两级分类、我的收藏、专题与文章、广告位一起上线时，数据库有三个迁移；专题、文章和广告位不需要改数据库。

| 迁移（按执行顺序） | 内容 |
| --- | --- |
| [20261219031000_favorite_categories.sql](supabase/migrations/20261219031000_favorite_categories.sql) | 收藏分组：`favorites.category_id`，`set_favorites` 接收可选的 `category` |
| [20261219090000_site_group_slugs.sql](supabase/migrations/20261219090000_site_group_slugs.sql) | 两级分类结构：分组 `slug`、`description`，`nav_tree()` 返回这两个字段 |
| [20261219090100_taxonomy_v2.sql](supabase/migrations/20261219090100_taxonomy_v2.sql) | 两级分类数据：新建分类与分组，按网址移动网站，删除迁空的旧分组 |

上线顺序：

1. 先发前端（合并到 main）。前端兼容迁移前的数据库：没有分组 `slug` 时锚点仍是 `#<分类>-<序号>`，有 `slug` 时用 `#<slug>`；`favorites.category_id` 不存在时收藏退回不带分组的查询并隐藏分组选项（登录后每次加载页面控制台会有一条 400，执行迁移后消失）。
2. 按文件名时间戳依次执行三个迁移，在第二个和第三个之间备份目录：
   1. 执行 `20261219031000_favorite_categories.sql` 和 `20261219090000_site_group_slugs.sql`。之后旧分组已有标识（例如 `/nav/films#video`），页面数据不变。
   2. 备份目录。备份放在不对外暴露的 schema 里，回滚时按这时的表结构恢复，所以要在结构迁移之后、数据迁移之前做：

      ~~~sql
      create schema if not exists backup;
      create table backup.categories as table public.categories;
      create table backup.site_groups as table public.site_groups;
      create table backup.sites as table public.sites;
      ~~~

   3. 执行 `20261219090100_taxonomy_v2.sql`。之后旧页面已经显示新分组，指向尚未生成页面的旧锚点停在当前页顶部。

   迁移命令见「数据库变更」。`db push` 会一次执行全部未执行的迁移，所以先把 `20261219090100_taxonomy_v2.sql` 暂时移出 `supabase/migrations` 再 push，备份后放回、再 push 一次；也可以在 SQL Editor 里按顺序分别执行三个文件的内容。
3. 同步快照并重新构建：手动运行 [catalog-sync.yml](.github/workflows/catalog-sync.yml)（或本地 `npm run catalog:pull` 后提交），main 重新发布后才会生成 `/nav/dev`、`/nav/design`、`/nav/news` 三个新页面、侧栏和站点地图。
4. 在 Search Console 重新提交站点地图。

执行数据迁移之后不要只回退前端：前端要按相反顺序回滚，先数据库后前端。旧版前端的指南查找只在「工具」分类里找 Carbon、Tool.lu、Supabase，遇到新分类的快照构建会失败。

回滚数据迁移（恢复第 2 步中的备份）：

~~~sql
begin;
-- 删除分类会把收藏的分组置空，先记下来，恢复后对仍存在的分类写回
create temporary table favorite_groups on commit drop as
  select user_id, url, category_id from public.favorites where category_id is not null;
delete from public.categories;  -- 级联删除分组和网站
insert into public.categories select * from backup.categories;
insert into public.site_groups overriding system value select * from backup.site_groups;
insert into public.sites overriding system value select * from backup.sites;
update public.favorites f set category_id = g.category_id
from favorite_groups g
where f.user_id = g.user_id and f.url = g.url
  and g.category_id in (select id from public.categories);
commit;
~~~

可选的进一步回滚（前端不依赖这些字段，可以保留）：

~~~sql
-- 撤销两级分类结构迁移：
-- 先把 20261218050308_init_navigation.sql 里的 nav_tree() 改成 create or replace 执行一遍，再执行
alter table public.site_groups drop column slug, drop column description;

-- 撤销收藏分组迁移：
-- 先把 20261218050310_user_favorites.sql 里的 set_favorites() 改成 create or replace 执行一遍，再执行
alter table public.favorites drop column category_id;
~~~

恢复备份会丢掉备份之后在后台做的改动和巡检记录；新分类（`ai`、`dev` 等）下的收藏分组会被置空。撤销后用 `npx supabase migration repair --status reverted <版本号>` 修正迁移记录，再同步快照、重新构建。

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
| `topic-end` | 专题页 | 网站列表和正文之后、常见问题之前 | 推广卡片，最多 4 张 | card | 同 `category-top` |
| `article-end` | 文章页 | 正文之后、常见问题之前 | 横幅 | banner、network | 同 `home-mid` |
| `topic-inline`、`article-inline` | 专题页、文章页 | 正文中部，只登记、尚未插入页面 | 横幅 | banner、network | 同 `home-mid` |

横幅和卡片的 `image` 是 1:1 图（横幅建议 128×128，卡片 96×96），未提供时按标题首字生成图标。`/admin` 和 `/me`（我的收藏）不展示广告，新增私人页面时加入 `adFreeRoutes`；`profiles.plan = 'pro'` 的用户也不展示，登录用户在套餐读取完成前只保留占位、不显示内容。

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
| 付费收录、分类推广 | `category-top`、`topic-end` 推广卡片，`category-inline` 横幅 |
| 品牌赞助 | `home-mid`、`guide-end`、`article-end` 横幅，`sidebar-foot`、`footer-text` 文字赞助 |
| 广告联盟 | 横幅位置的 `network` 素材（尚未接入） |
| 会员（高级版） | `profiles.plan = 'pro'` 去广告；`favorite_limit` 扩容收藏，见[收藏上限（付费扩容）](#收藏上限付费扩容) |

## 统计与隐私

沿用百度统计。浏览器启用 DNT 或 GPC 时不加载统计脚本。新增的 navigation 事件仅使用固定标签，记录页面类型、搜索提交、提交时无本地结果和出站点击，不附带搜索文本、目标 URL 或用户标识。页面类型标签由 [utils/events.ts](utils/events.ts) 的 `pageLabel()` 按路由给出：`home`、`category`、`detail`（指南页）、`topic`、`article`、`personal`（`/me`）。百度统计自身的访问数据由其脚本处理。搜索引擎偏好保存在本地，原有 Bing 联想会将输入内容发送到 Bing，失败或超时不影响本地检索。

登录后，账号邮箱和收藏保存在 Supabase，收藏只有本人可读写。自定义收藏属于个人数据，不产生任何带内容的统计事件。未登录的访客只会向 Supabase 请求公开的导航数据，不加载登录脚本。推荐网站的内容会公开发布为 GitHub Issue，表单提示用户不要填写个人信息；人机验证由 Cloudflare Turnstile 完成。

## 联系方式

邮箱：binhdu@foxmail.com
