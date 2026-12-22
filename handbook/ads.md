# 广告位

本文说明预留的广告位置、素材配置、预览方法、标注规范、隐私规则和变现路径。

为以后的广告和付费推广预留了位置与接入点。[data/ads.json](../data/ads.json) 默认是空数组，此时页面不渲染任何广告标记，也不加载广告样式和渲染代码，导出的 HTML 与未接入时一致；`npm run verify:export` 会检查导出页面中没有 `data-ad-slot`。

## 位置清单

位置在 [data/placements.ts](../data/placements.ts) 登记，页面中只放一行 `<AdSlot id="…" />`（[components/AdSlot.tsx](../components/AdSlot.tsx)）。

| 位置 id | 页面 | 位置 | 形态 | 接受的素材 | 尺寸与字数 |
| --- | --- | --- | --- | --- | --- |
| `home-mid` | 首页 | 常用网站之后、“按任务找工具”之前 | 横幅 | banner、network | 高 88px（≤560px 时 76px），宽度占满内容区；标题 ≤24 字，描述 ≤48 字 |
| `category-top` | 分类页 | 细分导航之后 | 推广卡片，最多 4 张 | card | 与网站卡片同尺寸；三列布局时只显示 3 张；标题 ≤16 字，描述 ≤30 字 |
| `category-inline` | 分类页 | 第 2 个分组之后 | 横幅 | banner、network | 同 `home-mid` |
| `guide-end` | 工具指南页 | “相关工具”之前 | 横幅 | banner、network | 同 `home-mid` |
| `sidebar-foot` | 全站 | 侧栏底部操作区之前，侧栏收起时隐藏 | 一行文字 | text | 高 34px；标题 ≤12 字 |
| `footer-text` | 全站 | 页脚最后一行；≤760px 时单独一行 | 文字链接 | text | 标题 ≤14 字 |
| `topic-end` | 专题页 | 网站列表和正文之后、常见问题之前 | 推广卡片，最多 4 张 | card | 同 `category-top` |
| `article-end` | 文章页 | 正文之后、常见问题之前 | 横幅 | banner、network | 同 `home-mid` |
| `topic-inline`、`article-inline` | 专题页、文章页 | 正文中部，只登记、尚未插入页面 | 横幅 | banner、network | 同 `home-mid` |

横幅和卡片的 `image` 是 1:1 图（横幅建议 128×128，卡片 96×96），未提供时显示落地页域名的网站图标（与网站卡片相同，见「[网站图标](catalog.md#网站图标)」）：有本站托管的图标就显示图标，其次是手绘标志，都没有时显示标题首字色块。`/admin` 和 `/me`（我的收藏）不展示广告，新增私人页面时加入 `adFreeRoutes`；`profiles.plan = 'pro'` 的用户也不展示，登录用户在套餐读取完成前只保留占位、不显示内容。

## 配置素材

在 data/ads.json 中添加素材。构建时用 zod 校验（[utils/ads.ts](../utils/ads.ts)），字段拼错、位置与形态不符、字数超限、id 重复或网址不是 https 都会让构建失败：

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

## 预览

~~~sh
NEXT_PUBLIC_ADS_DEMO=1 npm run dev
~~~

演示模式为每个已上线位置填充示例素材（[data/ads.demo.ts](../data/ads.demo.ts)），用于检查明暗主题和移动端效果。示例素材只打包进设置了该变量的构建，`verify:export` 会检查普通构建中不含示例素材。

## 标注与链接规范

- 每条素材都显示可见标记（广告、推广或赞助）。标记是链接文字的一部分，读屏软件会一并朗读。
- 链接统一带 `rel="sponsored nofollow noopener noreferrer"`、`target="_blank"` 和 `data-ad-slot`（位置 id）。
- 推广卡片沿用网站卡片的外观，但不进入站内搜索、收藏和结构化数据。

## 隐私

- 只记录两个固定事件：`ad_view`（位置一半进入视口，每次挂载记一次）和 `ad_click`，标签只有位置 id，不含素材、网址或用户信息。与其他统计一样，浏览器启用 DNT 或 GPC 时不发送。
- 不向广告主或第三方发送用户标识：链接不追加任何用户参数，跳转和外部图片请求都不带 Referer。UTM 等参数由广告主固定写在 `url` 里。
- `kind: "network"` 只预留了类型和加载入口（[utils/adNetworks.ts](../utils/adNetworks.ts)），目前没有接入任何广告联盟，也不加载第三方脚本；没有加载器的 network 素材会被跳过。接入联盟前需要补充隐私说明（Cookie、个性化广告和数据去向），按法规征得同意并遵守 DNT/GPC，并在主站根目录提供 `ads.txt`（放在 `public/ads.txt`；GitHub Pages 镜像在子路径下，`ads.txt` 只对主站有效）。

## 变现路径

| 收入来源 | 对应位置或字段 |
| --- | --- |
| 付费收录、分类推广 | `category-top`、`topic-end` 推广卡片，`category-inline` 横幅 |
| 品牌赞助 | `home-mid`、`guide-end`、`article-end` 横幅，`sidebar-foot`、`footer-text` 文字赞助 |
| 广告联盟 | 横幅位置的 `network` 素材（尚未接入） |
| 会员（高级版） | `profiles.plan = 'pro'` 去广告；`favorite_limit` 扩容收藏，见[收藏上限（付费扩容）](backend.md#收藏上限付费扩容) |
