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

GitHub Pages：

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

## 数据更新

网站数据位于 [data](data) 目录。新增网站时按分类编辑 JSON；若有好的网站希望收录，或发现其他问题，请提交 issue。

~~~json
{
  "url": "https://www.bilibili.com/",
  "name": "B站",
  "desc": "bilibili 是国内知名的视频弹幕网站。"
}
~~~

[data/schema.ts](data/schema.ts) 在测试和构建时检查分组和条目，网址必须为 HTTP(S) 且不含凭据。可选字段包括 icon、tag、disabled。运行 `npm run check:links` 查看重复网址，首页和分类可以共用链接。对已审核的数据可在本地运行 `npm run check:links -- --online`，使用最多四个并发 HEAD 请求检查链接，不跟随重定向。超时、拒绝访问及 404 等结果都需要人工复核，不会自动下架。CI 仅运行离线检查。

提交前运行：

~~~sh
npm test -- --runInBand
~~~

## 统计与隐私

沿用百度统计。浏览器启用 DNT 或 GPC 时不加载统计脚本。新增的 navigation 事件仅使用固定标签，记录页面类型、搜索提交、提交时无本地结果和出站点击，不附带搜索文本、目标 URL 或用户标识。百度统计自身的访问数据由其脚本处理。搜索引擎偏好保存在本地，原有 Bing 联想会将输入内容发送到 Bing，失败或超时不影响本地检索。

## 联系方式

邮箱：binhdu@foxmail.com
