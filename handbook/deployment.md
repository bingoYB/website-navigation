# 发布与构建

本文说明网站的发布分支与 Cloudflare Pages 设置，以及本地构建和校验导出产物的方法。

## 发布分支

网站 [nav.imbingo.top](https://nav.imbingo.top/) 部署在 Cloudflare Pages，通过 Git 集成从 main 自动发布。

GitHub Actions 在 PR 和 main 更新时运行检查、测试和完整构建（[validate.yml](../.github/workflows/validate.yml)），不负责发布。docs 是导出目录，已加入忽略规则；生成文件无需提交。仓库只长期保留 main 分支；原来的 master、cloud-page 等旧分支已于 2026-12-22 删除，提交都在 main 的历史里。

原来的 GitHub Pages 镜像（`bingoyb.github.io/website-navigation`）已于 2026-12-22 下线。

### Cloudflare Pages 设置

- 生产分支：main
- 构建命令：npm test -- --runInBand && npm run build && npm run export && npm run verify:export
- 构建输出目录：docs
- NEXT_PUBLIC_BASE_PATH 留空
- [functions](../functions) 目录自动部署为 Pages Functions（`/api/submit`）
- 响应头：[public/_headers](../public/_headers)。`/_next/static/` 下的文件名带内容哈希，浏览器长期缓存；图标缓存 7 天；站内跳转用的 `.txt` 数据加 `X-Robots-Tag: noindex`，避免和网页重复收录
- 变量：SUPABASE_URL、SUPABASE_PUBLISHABLE_KEY、TURNSTILE_SITE_KEY（明文），GITHUB_TOKEN、TURNSTILE_SECRET_KEY（密钥），由 `node scripts/setup-secrets.mjs` 写入

## 本地开发与验证

~~~sh
nvm use
npm ci
npm run dev
~~~

使用 Node 22。提交前执行 `npm run lint`、`npm run typecheck` 和 `npm test -- --runInBand`。Next.js 在 `npm run build` 时直接导出到 docs，原有 `npm run export` 作为旧 Cloudflare 构建命令的兼容入口，只检查已有产物。根路径构建后可通过 `npm start` 在 3009 端口预览。

构建并校验导出产物：

~~~sh
npm run build
npm run verify:export
~~~

代码仍然支持部署在子路径下：构建和校验时都设置 NEXT_PUBLIC_BASE_PATH（例如 `/website-navigation`）。页面中的静态资源统一通过 assetPath 生成路径，CSS 图片由 Next.js 打包。目前没有站点使用子路径，CI 也不检查这种构建。
