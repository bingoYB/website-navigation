# 路由、搜索引擎与内容

本文说明站点的路由与收录规则、答案引擎优化、专题与文章的写作和校验，以及问路签的签文。

## 路由与搜索引擎

| 路由 | 页面 | 收录 |
| --- | --- | --- |
| `/` | 首页 | 是 |
| `/nav/<分类>` | 分类页，固定 7 个：`tools`、`dev`、`design`、`study`、`news`、`life`、`films`。其中 `study`、`life`、`films`、`tools` 是原有地址，`dev`、`design`、`news` 是两级分类上线时（2026-12-20）新增的地址 | 是 |
| `/tools/[slug]` | 工具指南 | 是 |
| `/topics`、`/topics/[slug]` | 专题（见「[专题与文章](#专题与文章)」） | 是 |
| `/articles`、`/articles/[slug]` | 文章 | 是 |
| `/ask` | 问路签：抽一支签，得一句古诗文和一个网站（见「[问路签](#问路签)」）。入口在侧栏、首页「今日指路」、分类页的诗句、页脚、快速查找和 404 页 | 是 |
| `/about` | 关于本站：收录方式、巡检、广告、隐私说明、友情链接、反馈。页脚链接到它的 `#listing` 和 `#privacy` 两节，改动这两个锚点时同步修改 [components/Footer.tsx](../components/Footer.tsx) | 是 |
| `/ai` | 在 AI 里用仙人指路：MCP 地址、各程序的添加步骤和示例问题（见「[后端](backend.md)」）。入口在页脚和快速查找 | 是 |
| `/start` | 设置起始页：各浏览器和手机的设置步骤，在 [data/start.ts](../data/start.ts) 维护，菜单名称以每节链接的官方说明为准。入口在首页常用网站下方、页脚和快速查找 | 是 |
| `/promote` | 推广合作：在售的广告位、价格和素材要求，可以整页关闭（见「[推广合作页](ads.md#推广合作页)」） | 打开后收录；关闭时是 `noindex` 的 404 页 |
| `/me` | 我的收藏（见「[我的收藏](backend.md#我的收藏)」） | 否，`noindex` |
| `/admin` | 管理后台 | 否，`noindex` |

分类页内的分组锚点是 `/nav/<分类>#<分组标识>`，旧的 `#<分类>-<序号>` 锚点会在浏览器里跳到对应分组的新位置（见「[两级分类](catalog.md#两级分类)」）。侧栏按路由高亮（[utils/railCurrent.ts](../utils/railCurrent.ts)）：指南页高亮「工具」，`/start`、`/about`、`/promote` 和 `/admin` 不高亮任何项。

卡片仍直达官网，带「指南」的条目还可以打开 `/tools/[slug]`。在 [data/guides.ts](../data/guides.ts) 维护稳定的 slug、匹配域名、主题和使用建议。已发布的 slug 请保持不变。指南按域名在全部分类（含隐藏的 often）里找网站；网站被删除或标记失效时，构建跳过这条指南并输出 `[guides]` 警告，不会失败。全部指南都失效时，`/tools/` 下只导出一个 404 占位页 `_none`（与专题、文章的空集合做法相同），`verify:export` 照常通过。

每页的页脚列出分类、站内页面、关于和友情链接。友情链接在 [data/links.ts](../data/links.ts) 维护，页脚和 `/about` 共用同一份数据。

canonical、Open Graph、sitemap 和 robots 默认使用 `https://nav.imbingo.top`。换域名时在构建与校验环境中设置 `SITE_URL` 为新的源地址（不含路径）。

### 标题与分享图

- 分类页的标题是「分类名 + 导航：关键词」，关键词在 [data/taxonomy.ts](../data/taxonomy.ts) 的 `categoryKeywords` 维护。分组有较大变化时同步修改，只写分类里确实有的内容。
- 专题、文章和问路签各有一张 1200×630 的分享图，由 [scripts/make-share.mjs](../scripts/make-share.mjs) 生成到 `public/brand/share/`，图上的标题记录在 [data/share.json](../data/share.json)。新增内容或改标题后重新运行脚本（用法见文件开头，需要字体包）；没有运行时，页面自动改用品牌图，不会显示旧标题。
- 其他页面使用 `public/brand/share.png`。

### 收录徽章

`/about#badge` 提供一枚徽章和嵌入代码，给已经收录的网站挂在自己的页面上（[components/ListedBadge.tsx](../components/ListedBadge.tsx)）。图片 `public/brand/badge.png` 由 [scripts/make-badge.mjs](../scripts/make-badge.mjs) 生成。别的网站会直接引用这个地址，所以不要改文件名和长宽比例。从徽章点进来的访客，在统计里的来源是 `ref:listed`。

### 通知搜索引擎

[indexnow.yml](../.github/workflows/indexnow.yml) 每天 11:07（北京时间）运行 [scripts/indexnow.mjs](../scripts/indexnow.mjs)，对比线上页面的正文，把新增、改动和删除的页面提交给 IndexNow（Bing、Yandex 等；Google 和百度不支持，要在它们的站长平台提交 sitemap）。只重新构建、正文没变的页面不会提交。发布了想尽快被收录的内容，等部署完成后手动运行一次这个工作流。

`public/` 里以 32 位十六进制命名的 `.txt` 用来证明网站归属，文件名和内容都是同一个密钥，本来就要公开，不要删除。

### 安装到桌面

[app/manifest.ts](../app/manifest.ts) 让 Chrome 和 Edge 可以把网站安装成应用，没有 Service Worker，不提供离线访问。

- `display` 用 `minimal-ui`：应用窗口保留返回和刷新按钮。iOS 不支持这个值，26 之前的版本会用 Safari 打开图标，收藏不会分成两份；从 iOS 26 起由访客在添加时选择。
- 图标在 `public/brand/`：`icon-192.png` 和 `icon-512.png` 是圆形标志；`apple-touch-icon.png` 和 `icon-maskable-512.png` 铺满整个方形，由系统裁成圆角或圆形，留透明角在 iPhone 上会变成黑色。换标志时四张一起换。

### 首屏加载

- 山水图是多数页面最大的元素，只在样式里引用，浏览器发现得晚。[app/layout.tsx](../app/layout.tsx) 提前加载它，900px 以下的屏幕使用小图 `shanshui-small.webp`。替换图片时两张一起换，断点和 [styles/scene.css](../styles/scene.css) 的 `--painting` 保持一致。
- 站内链接用 [components/IntentLink.tsx](../components/IntentLink.tsx)，鼠标移入或键盘聚焦时才预取目标页；直接用 `next/link` 时加上 `prefetch={false}`。
- 左侧菜单的页面在当前页加载完一秒后，由 [components/Layout/useWarmPages.ts](../components/Layout/useWarmPages.ts) 以低优先级逐个预取，点击时直接显示；有页面正在打开时暂停；手机上打开菜单才开始，开启省流量模式或网络为 2G 时不预取。还没取到的页面，点击后菜单高亮先移动，页面顶部显示进度条。
- 弹窗和浮层（推荐网站、编辑收藏、天色、快速查找）在第一次打开时才加载。

### 答案引擎优化（AEO）

在 `data/guides.ts` 中为每个任务写一个具体问题（`question`），用一两句话说明工具能做什么、如何操作和预期结果（`answer`）。将容易出错的步骤放在 `tip`，用 `source` 和 `sourceTitle` 链接到能核实该功能的官方资料。功能变化时同步复核答案和来源，并把 `updated` 改成当天；这个日期会显示在页面上，也会写入 JSON-LD 和 sitemap，没有改内容就不要改日期。

指南页的 h1 是问题本身，网站名在它上面。

首页按任务链接到全部指南。分类介绍、答案和出处直接写入静态 HTML。页面正文、摘要和 JSON-LD 共用数据。构建后运行 `npm run verify:export`，离线检查首页问题与详情页的对应关系、分类锚点、分类 JSON-LD 与页面上的网站是否一致、官方链接和主站规范地址。检查不验证外部页面的可用性或事实准确性。

发布后用 Search Console 检查主站网址的抓取与索引状态，并检查 CDN 是否误拦 Googlebot 或 OAI-SearchBot。可参考 [Google 生成式 AI 搜索优化指南](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) 和 [OpenAI 爬虫说明](https://developers.openai.com/api/docs/bots)。

## 专题与文章

专题（`/topics/[slug]`）围绕一个场景介绍一组网站，文章（`/articles/[slug]`）介绍单个网站，索引页分别是 `/topics` 和 `/articles`。两类页面都在构建时生成静态 HTML，内容放在仓库里：

~~~text
content/
  topics/<slug>.md     专题
  articles/<slug>.md   文章
~~~

文件名就是 slug，只能用小写字母、数字和连字符，发布后不要改。加载、校验和渲染集中在 [data/content.ts](../data/content.ts)，页面只依赖它的导出，以后把内容迁到私有仓库或 Supabase 时只需替换这一处。构建时用 gray-matter 解析 frontmatter、marked 渲染正文、zod 校验字段，字段写错或缺失会让构建失败并指出文件。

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

正文建议按「是什么 / 适合谁 / 核心功能 / 怎么用 / 限制与注意」组织。标题从 `##` 开始，正文出现一级标题会让构建失败；常见问题写在 `faq` 里，不要在正文重复。网站在 [data/guides.ts](../data/guides.ts) 有指南时，文章和指南页会互相链接。

### 引用目录中的网站

`sites[].url`、`site` 和 `alternatives` 都要指向公开目录里的网站。匹配按域名进行，忽略协议和 `www.`；同一域名有多个条目时按路径区分。网站名称和简介以目录为准。目录可以在线修改，所以引用失效不会让构建失败：

- 引用的网站不在目录中或已标记失效：跳过该条，并输出警告。
- 专题的有效网站少于 3 个，或文章的主站点不在目录中：该页不生成。
- 文章的主站点只是被标记失效：照常生成，显示「暂时失效」，不提供出站链接。

构建日志中以 `[content]` 开头的警告就是这类情况，需要修改内容或目录。

### 写作规范

沿用上面 [AEO 小节](#答案引擎优化aeo)的要求：答案先行，`description` 直接说明这是什么、适合谁；专题的「快速结论」由每个网站的 `note` 生成。功能、额度、价格和限制都要先到官方页面核实，拿不准的不写，也不要照搬官网宣传语；文章在 `sources` 里列出依据。免费额度和价格变化快，正文写明「以官网页面为准」，复核后更新 `updated`。

正文里以 `/` 开头的站内链接和图片会自动加上路径前缀，外部链接会加上 `target="_blank" rel="nofollow noopener noreferrer"` 和出站统计标记。不要在正文里手写 HTML 链接，否则会缺少这些处理。

### 站内入口与校验

侧栏有「专题」「文章」入口；首页有「专题与文章」区块；分类页有同分类专题时显示「相关专题」；有文章的网站卡片显示「介绍」。sitemap 收录四类路由，专题、文章和指南带 `lastModified`。统计的 page_view 新增 `topic`、`article` 两个固定标签（完整标签见「[统计与隐私](privacy.md#统计与隐私)」）。

`npm test` 覆盖 frontmatter 校验、站点匹配与失效回退、slug 唯一性。`npm run verify:export` 额外检查新页面的 canonical 与 sitemap、唯一 h1、面包屑、JSON-LD 与正文一致（专题 `ItemList` 与网站列表、FAQ、文章日期与标签）、文章 citation 为 https 且在页面可见，以及索引页是否列出全部已导出的页面。

## 问路签

`/ask` 让访客抽一支签，得到一句古诗文、一句闲话和一个可以去的网站。签文在 [data/sticks.ts](../data/sticks.ts)，每支对应目录里的一个分组，目前 46 支。分类页的分组标题旁和首页「今日指路」用的是同一份诗句。

新增分组后补一支签：

- 加在数组末尾，不插队、不删除、不调换顺序。第几签由位置决定，已经写在访客保存的图片和链接（`/ask#46`）里。
- `verse` 用古诗文原句，先查到可靠的出处，再写进 `source`。`name` 取其中最为人熟知的一句，与原文一致。
- `todo`（宜）不超过 7 个字，`says`（仙人说）不超过 48 个字，写这组网站能帮上什么忙，语气轻松。不写吉凶和运势，也不拿人取笑。
- 用到新的字时重新生成字体，方法见 [scripts/subset-fonts.mjs](../scripts/subset-fonts.mjs) 开头。漏了这一步，`npm test` 会指出缺的字。

分组从目录里删除后，对应的签不再被抽到，旧链接仍能打开。去处每天换一个，有图标、简介完整的网站排在前面，规则与「今日指路」相同（[utils/dailySites.ts](../utils/dailySites.ts)）。

「存成图片」由浏览器绘制（[utils/stickPicture.ts](../utils/stickPicture.ts)），不经过服务器。图上的二维码固定指向 `https://nav.imbingo.top/ask?ref=qian`，换域名时重新生成。扫码和点开分享链接的访客，在统计里的来源是 `ref:qian`。
