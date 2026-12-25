# 导航目录

本文说明导航数据的来源与快照、两级分类的结构和约定、检索词、网站图标，以及每天的失效巡检。

## 导航数据

数据以 Supabase 为准。日常在 [管理后台](https://nav.imbingo.top/admin) 增删改网站；批量调整分组或排序时，也可以在 Supabase 控制台的 Table Editor 直接编辑 `sites`（`group_id` 指向分组，`sort` 控制顺序，`disabled` 标记失效）。

- 页面先用构建时的快照 [data/catalog.json](../data/catalog.json) 渲染，浏览器再从 `nav_tree()` 拉取最新数据替换，所以改完刷新即可看到。
- `npm run build` 前会自动拉取最新快照，拉取失败时沿用仓库里的快照，构建不依赖数据库在线。
- [catalog-sync.yml](../.github/workflows/catalog-sync.yml) 每天把数据库快照提交回 main，同时保持免费项目活跃（Supabase 免费项目闲置 7 天会暂停）。
- 顶层分类固定（见下文「[两级分类](#两级分类)」）；新增分组或网站不需要重新构建。
- 运行 `npm run check:links` 查看重复网址，`npm run check:links -- --online` 联网检查链接。

### 两级分类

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

`study`、`films` 沿用原有的网址，所以 id 与标题字面不一致。隐藏分类 `often` 是首页的默认常用，不在侧栏显示。从 `often` 移除网站时，还要把它原来的网址、名称和简介加进 [utils/favorites.ts](../utils/favorites.ts) 的 `retiredDefaults`，否则老访客的收藏里会留下一条带小锁的副本。

约定：

- 顶层只有这 7 个：不增、不减、不改名，id 永久不变。
- 归类先看受众：给开发者用的归「开发」，给设计与创作者用的归「设计」。再看目的：为了学会归「知识」，为了了解动态归「资讯」，过日子用的归「生活」，消遣用的归「娱乐」。都不是就归「工具」。一个网站只属于一个分组。
- 新建分组：至少有 3 个网站，并且能用一个明确的任务或对象命名；不够时先放进最接近的分组。建好后给它补一支[问路签](seo-and-content.md#问路签)，没有签的分组照常显示，只是不会被抽到。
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

分组简介和每个网站的归属在 [scripts/taxonomy-v2.json](../scripts/taxonomy-v2.json)。

- 还没有网站的分组暂不创建，收录对应网站时按词表的 slug 新建。目前只有 news/community 还没有创建；design/fonts、design/ai、study/language、news/general、life/travel 已于 2026-12-20 创建。
- 初始词表里有几个分组不足 3 个网站，先保留；「至少 3 个」适用于以后新建的分组。

[data/taxonomy.ts](../data/taxonomy.ts) 有三张表：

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

两级分类上线时的迁移、上线顺序、回滚方法和本地验证命令见「[2026-12 两级分类上线记录](history/2026-12-taxonomy-rollout.md)」。

## 检索词

访客常按要办的事来搜（「把图片背景去掉」），而不是按网站的名字。[data/keywords.json](../data/keywords.json) 给每个网站补上名称和简介里没有的说法，只供搜索使用，页面上不显示，也不写回数据库。

- 键是 `urlKey(site.url)`（见 [utils/submission.ts](../utils/submission.ts)：去掉协议、`www.` 和末尾斜杠，全部小写），值是用一个空格隔开的词。每行一条，按键排序，整个文件不超过约 70 KB。
- 每个网站 3 到 10 个词。写人们真的会输入的话：任务（`抠图`）、口语（`网速慢`）、别名和英文名（`k8s`）。动词和宾语写在一起（`剪视频`），「视频怎么剪」这样倒着说也能搜到。
- 只写网站确实有的功能，拿不准就打开看一眼，仍不确定就不写。不写「好用」「免费」「工具」这类放在哪个网站都成立的词，不写广告语，不写人名。
- 新网站没有检索词也能按名称和简介搜到，测试不会因此失败。运行 `npm run keywords:missing` 列出还没有检索词的网站，以及网站已经移除的多余条目，有空时补上或删掉。

搜索规则在 [utils/search.ts](../utils/search.ts)，全部在本地计算，不调用模型。结果分三层：名称、网址、简介或标签里有这些字的排在最前；靠检索词才对上的其次；最后把整句话去掉「帮我」「怎么」等虚词，拆成词后按稀有程度和出现的位置打分，最多补 8 个。改动规则或检索词后运行 `npm test -- search keywords`：[tests/fixtures/search-questions.json](../tests/fixtures/search-questions.json) 里的日常问题，至少 90% 要在前 5 个结果里出现合适的网站。不要为了通过测试把题目原样抄进检索词。

## 网站图标

网站卡片显示各网站自己的图标，图标文件全部放在本站 [public/icons](../public/icons)（`<域名>.webp`，96×96），页面不会从其他网站或图标服务加载图片，访客的浏览记录不会因此外泄。没有图标的网站仍显示首字母色块，少数常用网站另有手绘标志作为后备。

- [scripts/fetch-icons.mjs](../scripts/fetch-icons.mjs)（`npm run icons:fetch`）读取 [data/catalog.json](../data/catalog.json)，按顺序尝试：后台「图标」字段、网页声明的图标（apple-touch-icon、带尺寸的 icon、Web App Manifest）、站点根目录的 `/apple-touch-icon.png` 和 `/favicon.ico`，前面全部失败时才查询公共图标服务。取第一个短边不小于 48px 的图标，没有就取不小于 32px 的最大者，更小的记为未命中（首字母色块比放大的 16px 图标好看）。
- 所有图标都由脚本重新编码为 WebP，不保存原文件，也不保存 SVG（同源 SVG 打开后可以执行脚本）。透明图标裁边后居中缩放到 64×64，接近白色的图标加深色底；大部分不透明（≥ 90%）且接近正方形（长宽比 ≤ 1.15）的图标铺满；完全不透明的长方形图标等比缩放，空白处用边缘颜色填充。裁边后长宽比超过 2:1 的多半是文字标志，不当作图标：跳过它换下一个来源，都不合适时记为未命中。
- [data/icons.json](../data/icons.json) 列出有图标文件的域名，页面据此决定是否显示图片；[data/icon-sources.json](../data/icon-sources.json) 记录每个域名选用的来源、尺寸、日期，或未命中的原因，页面不读取。
- [catalog-sync.yml](../.github/workflows/catalog-sync.yml) 每天同步快照后，为还没有图标的新网站抓取图标，和快照一起提交；未命中的网站 7 天后重试。图标步骤失败不影响快照提交。
- 后台「图标」字段可选，填写后作为首选来源（太小或打不开时自动换下一个来源）；修改后次日同步时重新抓取。
- 浏览器缓存图标文件一周（[public/_headers](../public/_headers)，由 Cloudflare 读取），重新抓取的图标最晚一周后对老访客生效。

单独重新抓取某个网站（域名小写、不带 `www.`，可重复 `--host`），或全部重新抓取：

~~~sh
npm run icons:fetch -- --host github.com
npm run icons:fetch -- --all
~~~

部分国内网站或有反爬验证的网站在海外或本机网络下可能抓取失败，记为未命中，不做绕过。

图标版权归各网站所有，本站仅用于标识对应链接。

## 失效巡检

[site-check.yml](../.github/workflows/site-check.yml) 每天 08:37（北京时间）运行 [scripts/check-sites.mjs](../scripts/check-sites.mjs)，结果写入 `sites` 的 `check_status`、`check_detail`、`checked_at`、`fail_count`：

| 结果 | 判定 | 处理 |
| --- | --- | --- |
| 正常 | 2xx/3xx | 清零失败次数；若之前被巡检标记失效，自动恢复 |
| 需复核 | 401/403/429/503、超时、连接被重置、证书链不完整 | 只记录，不标记失效，失败次数不变（多为反爬或海外访问受限） |
| 无法访问 | 域名不存在、拒绝连接、证书过期或不匹配、404/410、其他 5xx | 失败次数加 1，累计 3 次后自动标记失效（`disabled_reason = 'auto'`）；只有「正常」会清零 |

有网站被自动标记时，工作流会开一个带 `link-check` 标签的 Issue，你会收到邮件。手动标记失效的网站（`disabled_reason = 'manual'`）不会被巡检自动恢复。本机试运行（不写入）：`node scripts/check-sites.mjs --dry-run`。
