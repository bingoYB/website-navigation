# 发布与构建

本文说明网站的发布分支、Cloudflare Workers 设置和从 Pages 切换的步骤，以及本地构建和校验导出产物的方法。

## 发布分支

网站 [nav.imbingo.top](https://nav.imbingo.top/) 正在从 Cloudflare Pages 迁移到 Cloudflare Workers。完成「[从 Pages 切换](#从-pages-切换)」之前，正式域名仍由 Pages 提供；两边都通过 Git 集成从 main 自动发布。

GitHub Actions 在 PR 和 main 更新时运行检查、测试和完整构建（[validate.yml](../.github/workflows/validate.yml)），不负责发布。docs 是导出目录，已加入忽略规则；生成文件无需提交。仓库只长期保留 main 分支；原来的 master、cloud-page 等旧分支已于 2026-12-22 删除，提交都在 main 的历史里。

原来的 GitHub Pages 镜像（`bingoyb.github.io/website-navigation`）已于 2026-12-22 下线。

### Cloudflare Workers 设置

运行时配置在 [wrangler.jsonc](../wrangler.jsonc)：静态目录 `docs`、404 页面、公开变量和日志。静态文件直接由 Cloudflare 返回；[worker/index.ts](../worker/index.ts) 只处理 `/api/submit`，以及没有匹配文件的地址。

控制台里的构建设置：

- 生产分支：main
- 构建命令：npm test -- --runInBand && npm run build && npm run verify:export
- 部署命令：npx wrangler deploy
- 预览命令（其他分支）：npx wrangler preview
- NEXT_PUBLIC_BASE_PATH 留空
- 密钥：GITHUB_TOKEN、TURNSTILE_SECRET_KEY、TURNSTILE_SITE_KEY，由 `node scripts/setup-secrets.mjs` 写入，之后的部署不会清除
- 域名在 Settings → Domains & Routes 绑定，不写进 wrangler.jsonc：fork 可以直接部署，自动部署也不会改动正式域名的 DNS

响应头在 [public/_headers](../public/_headers)，只作用于静态文件。`/_next/static/` 下的文件名带内容哈希，浏览器长期缓存；图标缓存 7 天；站内跳转用的 `.txt` 数据加 `X-Robots-Tag: noindex`，避免和网页重复收录。`X-Content-Type-Options` 和 `Referrer-Policy` 在 Pages 上是默认值，在 Workers 上要自己写。

### 从 Pages 切换

1. 新建 Worker 并得到 `workers.dev` 地址：在控制台导入本仓库，或先在本机运行 `npm run build && npx wrangler deploy`，再到 Worker 的 Settings → Build 连接仓库。连接后要等 main 有新提交，才会开始第一次自动构建。
2. 在本机运行 `node scripts/setup-secrets.mjs` 写入密钥。
3. 在 `workers.dev` 地址上检查首页、分类页、404 页面，并提交一次推荐。
4. 在本机运行 `npm run build && npx wrangler deploy --domain nav.imbingo.top`，并确认替换现有的 DNS 记录。wrangler 会把指向 Pages 的 CNAME 记录换成 Worker 的，不需要先删除。在控制台操作则必须先删除这条记录，再给 Worker 添加域名，中间网站无法访问。
5. 稳定运行一段时间后，在 Pages 项目移除这个域名并停用自动部署，删除 `functions/` 和本节，并在 wrangler.jsonc 把 `workers_dev` 改为 false，避免多一个可访问的副本。

回滚：在 Worker 上移除域名，再到 Pages 项目重新添加。第 5 步之前 Pages 一直随 main 更新，切回去就是最新内容。

### Cloudflare Pages 设置（切换完成前）

- 生产分支：main
- 构建命令：npm test -- --runInBand && npm run build && npm run export && npm run verify:export
- 构建输出目录：docs
- NEXT_PUBLIC_BASE_PATH 留空
- [functions](../functions) 目录自动部署为 Pages Functions，只转调 [worker/submit.ts](../worker/submit.ts)
- 变量沿用控制台里已有的值，`setup-secrets.mjs` 不再写入 Pages

## 本地开发与验证

~~~sh
nvm use
npm ci
npm run dev
~~~

使用 Node 22。提交前执行 `npm run lint`、`npm run typecheck` 和 `npm test -- --runInBand`。Next.js 在 `npm run build` 时直接导出到 docs，原有 `npm run export` 作为旧 Cloudflare 构建命令的兼容入口，只检查已有产物。根路径构建后可通过 `npm start` 在 3009 端口预览页面，或用 `npm run worker:dev` 连同响应头、404 页面和推荐接口一起预览。

构建并校验导出产物：

~~~sh
npm run build
npm run verify:export
~~~

代码仍然支持部署在子路径下：构建和校验时都设置 NEXT_PUBLIC_BASE_PATH（例如 `/website-navigation`）。页面中的静态资源统一通过 assetPath 生成路径，CSS 图片由 Next.js 打包。目前没有站点使用子路径，CI 也不检查这种构建。
