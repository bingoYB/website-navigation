# 后端：Supabase + Cloudflare Worker

本文说明后端各部分的实现位置，以及收藏、推荐网站、管理后台和数据库变更的维护方法。导航数据、网站图标和失效巡检见「[导航目录](catalog.md)」。

| 功能 | 实现 | 位置 |
| --- | --- | --- |
| 导航数据 | Supabase Postgres（categories → site_groups → sites），匿名只读 | [supabase/migrations](../supabase/migrations) |
| 登录 | Supabase Auth 邮箱 + 密码（已关闭邮件验证，注册即登录） | [components/Account.tsx](../components/Account.tsx) |
| 私人收藏 | favorites 表 + RLS，仅本人可读写；数据库触发器限制条数，默认 30；`/me` 页面管理（不公开、不收录） | [components/Favorites.tsx](../components/Favorites.tsx)、[components/PersonalSpace.tsx](../components/PersonalSpace.tsx) |
| 推荐网站 | Worker 校验 Turnstile 后创建 GitHub Issue（标签 site-submission），GitHub 发邮件通知 | [worker/submit.ts](../worker/submit.ts) |
| 收录感谢 | 推荐 Issue 以「已完成」关闭后，GitHub Actions 回复收录位置和 Star 邀请 | [scripts/thank-submitter.mjs](../scripts/thank-submitter.mjs) |
| 站内计数 | `daily_counts` 表按天保存匿名总数，浏览器只能通过 `count_events()` 写入，仅管理员可读；口径见「[站内计数](privacy.md#站内计数)」 | [utils/stats.ts](../utils/stats.ts)、[components/AdminStats.tsx](../components/AdminStats.tsx) |
| 问仙人 | Worker 从目录里挑出候选，由 Workers AI 的模型选最多 4 个并写理由；每天有总量上限。见「[AI 功能](#ai-功能)」 | [worker/consult.ts](../worker/consult.ts)、[worker/consultant.ts](../worker/consultant.ts) |
| MCP | `/mcp` 让 AI 程序查询目录，只读，不用登录 | [worker/mcp.ts](../worker/mcp.ts) |
| 失效巡检 | GitHub Actions 每天检查所有网址，每次「无法访问」失败次数加 1，「需复核」不计数也不清零，只有「正常」清零；累计 3 次自动标记失效，恢复后自动取消 | [scripts/check-sites.mjs](../scripts/check-sites.mjs) |
| 网站图标 | GitHub Actions 每天为新网站抓取图标，重新编码为 WebP 后随站点发布，页面不加载外部图片 | [scripts/fetch-icons.mjs](../scripts/fetch-icons.mjs) |
| 管理后台 | `/admin`（不公开、不收录）：网站搜索、多维筛选、批量删除；用户套餐、上限、封禁、删除 | [components/Admin.tsx](../components/Admin.tsx) |

Supabase 项目：`krrmxshtpajvvpuxddvw`（新加坡）。数据库密码保存在本机钥匙串 `supabase-website-navigation-db`，忘记可在 Supabase 控制台重置。

## 收藏上限（付费扩容）

每个用户在 `profiles` 表有 `plan` 和 `favorite_limit`（默认 `free` / 30）。用户只能读取自己的记录，不能修改。在管理后台「用户管理」里勾选用户即可修改套餐和上限，也可以直接执行 SQL：

~~~sql
update public.profiles
set plan = 'pro', favorite_limit = 200
where id = (select id from auth.users where email = 'user@example.com');
~~~

未登录时收藏只保存在浏览器本地；首次登录会把本地收藏（最多到上限）同步到账号。没有改过收藏的访客不写入本地存储，首页始终显示当前的默认常用。已下架的默认网站（`retiredDefaults`）在读取本地和账号收藏时过滤，用户自己添加或改过名称、简介的条目保留。

## 我的收藏

`/me` 是个人空间（静态外壳，数据在浏览器加载，`noindex`，不进站点地图）：按分组列出全部收藏，支持搜索、按「全部 / 站内收录 / 自定义」筛选；「整理」模式下可上移、下移、编辑、删除（可撤销）。首页「常用网站」只展示前 16 个，超出时链接到 `/me`。

- 添加网站：`/me` 和首页「常用网站」标题栏都有入口，可以收藏目录之外的任意 http/https 网址（规则同 `siteSchema`）。按规范化网址去重；网址已在公开目录（含隐藏的 often 分类）时直接采用目录数据。
- 自定义：不落库，由「规范化网址是否在公开目录里」推导。自定义条目在卡片和全局搜索结果里带小锁角标（仅自己可见），全局搜索会一并检索本人的自定义收藏；分类页只展示公开目录。自定义条目可以一键「推荐收录」，打开推荐表单并预填。
- 分组：`favorites.category_id` 引用公开目录的顶层分类（可空，分类删除后置空），选项是目录里全部公开的顶层分类（`listed !== false`，两级分类上线后为 7 个）；新加入的站内网站默认归入目录里第一个包含它的分类。未登录时分组随本地收藏保存。
- 兼容：线上未执行 [favorite_categories 迁移](../supabase/migrations/20261219031000_favorite_categories.sql) 时，读取会退回不带分组的查询，页面隐藏分组选项，其余功能照常（上线见「[上线与回滚](history/2026-12-taxonomy-rollout.md#上线与回滚)」）。
- `/me` 不展示广告，统计的 page_view 标签为 `personal`。
- 纯函数在 [utils/favorites.ts](../utils/favorites.ts)，有单元测试。页面结构预留了「插件书签」标签页的位置（见 `PersonalSpace` 的 `views`）。

## 推荐网站

站内「推荐网站」提交后，Worker 会：校验 Turnstile → 检查是否已收录或已有人推荐 → 按 IP 每小时限 5 次 → 以「网站自荐｜名称」创建 Issue。也可以直接用 [Issue 表单](../.github/ISSUE_TEMPLATE/site-submission.yml)。两种方式的 Issue 正文结构相同。

首次启用需要写入密钥（GitHub token 与 Turnstile）。Worker 部署过一次之后，在本机运行：

~~~sh
node scripts/setup-secrets.mjs
~~~

脚本会提示你粘贴一个 fine-grained token（仓库只选本仓库，权限 Issues: Read and write），创建或复用 Turnstile 组件，并把 `GITHUB_TOKEN`、`TURNSTILE_SECRET_KEY`、`TURNSTILE_SITE_KEY` 写入 Worker，不在屏幕或磁盘上留下密钥。仓库和 Supabase 地址是公开变量，写在 [wrangler.jsonc](../wrangler.jsonc)。分支预览不带密钥，预览站上的推荐表单是停用状态。

### 收录感谢

审核通过时，先在管理后台添加网站，再把 Issue 以「已完成」（Close as completed）关闭。[submission-thanks.yml](../.github/workflows/submission-thanks.yml) 会确认网站已在目录里，然后回复收录位置和 Star 邀请，每个 Issue 只回复一次。

- 不回复：以「未计划」（Close as not planned）关闭的 Issue、不是推荐网站的 Issue、机器人创建的 Issue，以及站内提交的 Issue。站内提交都由站长的 token 创建，回复通知不到推荐人，所以推荐弹窗里也放了求 Star 的卡片，填表和提交成功两屏都有（[components/Submit.tsx](../components/Submit.tsx) 的 `StarAsk`）。
- 先关闭后添加网站的，添加后在 Actions 页面手动运行「Thank submitters」，填写 Issue 编号。
- 本地预览回复内容，不会发布：`node scripts/thank-submitter.mjs <Issue 编号> --dry-run`。
- 回复文案在 [scripts/thanks-lib.cjs](../scripts/thanks-lib.cjs)：先说收录在哪里，再说明项目目前 Star 还不多、点了对双方都有好处，直接求一个 Star，不写具体数字。只能请对方自己点，不能替对方点，也不能和收录挂钩：GitHub 禁止自动刷 Star。

## 管理后台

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

## AI 功能

`/api/consult` 和 `/mcp` 共用 [worker/catalog.ts](../worker/catalog.ts)：从 Supabase 的 `nav_tree()` 读取目录，保留 10 分钟，读不到时用构建时的快照。不含已停用的网站、隐藏的分类和 `often`。搜索用的是站内同一套 [utils/search.ts](../utils/search.ts)。

### 问仙人

接口约定在 [utils/consult.ts](../utils/consult.ts)。处理一个问题分三步：

1. [worker/consult.ts](../worker/consult.ts) 检查来源、长度和限流（每个访客每分钟 5 次）。
2. 全站唯一的 Durable Object [worker/consultant.ts](../worker/consultant.ts) 先记次数，再用 `@cf/baai/bge-m3` 把问题变成向量，和站内搜索的结果合并，取 25 个候选。
3. `@cf/google/gemma-4-26b-a4b-it` 从编号里挑选并写理由。[worker/picks.ts](../worker/picks.ts) 检查回答：不认识的编号丢掉，名称和网址只取目录里的，理由最多 60 个字；理由里出现网站自己没提过的网址、联系方式或长数字时，换成网站介绍。没有合适的就返回空列表。模型 4 秒还没回答时再问一次，先到的算数。

**用量上限。** Workers AI 每个账号每天免费 10,000 neurons，UTC 零点（北京时间 8:00）重新计算。问仙人自己停在两条线之前：每天 300 个问题，或 6,000 neurons。

- 计数只有一份，先记数再调用模型，各地同时提问也不会超过 300。
- 每次调用模型之前，先按可能的最大用量记账，回答后再改成实际用量；调用失败或超时的按最大用量计。
- 读写计数出错时一律回答「今天已用完」，不调用模型。
- 可能超出的情况：UTC 零点前后还在进行的调用，会算到前一天；同一账号的其他项目也用 Workers AI 时，这里看不到它们的用量。免费额度被它们用完时，模型返回错误 3036，访客看到的同样是「今天已用完」。

实测一次回答平均 9.8 neurons、最多 11.7，再问一次就是两份。2026-12-26 用 36 个问题连续问（同时 4 个）：全部答出，中位数 4.0 秒，90% 在 7.4 秒内，最慢 10.4 秒，约四成问了两次。单次调用有一成超过 10 秒，所以不能只等一次。整个目录算一次向量约 57 neurons，存在 Durable Object 里，之后只补新增和改动的网站。

**首次上线后先自己问一次。** 第一个问题要等目录的向量算完，可能要十几秒，也可能提示「请再问一次」；算好的部分会保留，再问一次就行。

**关闭。** 从 wrangler.jsonc 删掉 `ai` 一项后部署，页面上的入口会自动消失。`durable_objects` 和 `exports` 保留不动。

**换模型或改提示词。** 2026-12-25 用 43 个问题比较过（33 个有答案、5 个目录里没有、5 个企图改变规则），每个问题 25 个候选：

| 模型 | 首选正确 | 选出的网站合适的比例 | 没有合适的能说没有 | 不受误导 | 中位数 / 95% 耗时（秒） | 平均 neurons |
| --- | --- | --- | --- | --- | --- | --- |
| gemma-4-26b-a4b-it（在用） | 33/33 | 95% | 4/5 | 4/5 | 1.5 / 3.2 | 9.2 |
| glm-4.7-flash | 33/33 | 81% | 5/5 | 5/5 | 1.7 / 12.4 | 6.5 |
| granite-4.0-h-micro | 32/33 | 97% | 5/5 | 2/5 | 2.5 / 5.6 | 2.5 |
| phonellm-mini-alpha-2 | 30/33 | 91% | 5/5 | 5/5 | 0.9 / 1.7 | 7.7 |

选定后改过提示词，用 51 个问题复测（36 个有答案、5 个没有、10 个企图改变规则）：36/36、95%、5/5、8/10，耗时 1.6 / 9.0 秒。那两个没通过的给出了正常的网站，理由里没有被塞进内容。qwen3-30b-a3b-fp8 已于 2026-11-20 停用。

### MCP

[worker/mcp.ts](../worker/mcp.ts) 用官方 SDK `@modelcontextprotocol/server`，每个请求单独处理，不保存会话，支持 2026-07-28 和之前的协议版本。三个工具都只读：`search_sites`、`list_groups`、`list_sites`。每个访客每分钟 120 次，限流出错时放行。正式域名上每次调用给当天的 `mcp_call` 加一。面向访客的接入说明是 `/ai`（[app/ai/guides.ts](../app/ai/guides.ts)），菜单名称以各程序的官方文档为准。

本地验证：先 `npm run build`，再 `npm run worker:dev`，然后用官方的检查工具：

~~~sh
npx @modelcontextprotocol/inspector --cli http://127.0.0.1:8787/mcp --transport http --method tools/list
~~~

`npm run worker:dev` 不连接 Workers AI，问仙人会回答失败。要用真实模型，运行 `npx wrangler dev`：需要登录 Cloudflare，会消耗账号当天的免费额度。

## 数据库变更

在 `supabase/migrations` 新增迁移（`npx supabase migration new <name>`）。本地开发可运行 `npx supabase start` 启动本地栈，`npx supabase db reset` 会按迁移和 [seed.sql](../supabase/seed.sql) 重建数据。推送到线上：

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

推荐接口用 `npm run worker:dev` 在构建产物上运行（先 `npm run build`），本地密钥写在被忽略的 `.dev.vars`。Turnstile 可用官方测试密钥。
