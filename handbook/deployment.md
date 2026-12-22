# 发布与构建

本文说明两个发布平台的分支与设置，以及本地构建和校验导出产物的方法。

- [Cloudflare Pages](https://nav.imbingo.top/)
- [GitHub Pages](https://bingoyb.github.io/website-navigation/)

## 发布分支

两个站点都从 main 发布：Cloudflare Pages 是主站，GitHub Pages 是内容相同的镜像。镜像的 canonical 指向主站，搜索引擎只收录主站。

| 平台 | 构建路径 | 发布方式 |
| --- | --- | --- |
| Cloudflare Pages | 网站根目录 | Git 集成，生产分支为 main |
| GitHub Pages | /website-navigation | main 更新后由 GitHub Actions 发布 |

路径差异由 NEXT_PUBLIC_BASE_PATH 构建参数控制。页面中的静态资源统一通过 assetPath 生成路径，CSS 图片由 Next.js 打包。

GitHub Actions 会在 PR、main 和 master 更新时验证两种路径的完整构建。docs 是导出目录，已加入忽略规则；生成文件无需提交。原 cloud-page、nextjs-version 分支保留历史，不再用于日常发布，旧的强推 master 工作流已停用。

### 平台设置

Cloudflare Pages：

- 生产分支：main
- 构建命令：npm test -- --runInBand && npm run build && npm run export && npm run verify:export
- 构建输出目录：docs
- NEXT_PUBLIC_BASE_PATH 留空
- [functions](../functions) 目录自动部署为 Pages Functions（`/api/submit`）
- 响应头：[public/_headers](../public/_headers)。`/_next/static/` 下的文件名带内容哈希，浏览器长期缓存；图标缓存 7 天；站内跳转用的 `.txt` 数据加 `X-Robots-Tag: noindex`，避免和网页重复收录。GitHub Pages 不读取这个文件
- 变量：SUPABASE_URL、SUPABASE_PUBLISHABLE_KEY、TURNSTILE_SITE_KEY（明文），GITHUB_TOKEN、TURNSTILE_SECRET_KEY（密钥），由 `node scripts/setup-secrets.mjs` 写入

GitHub Pages：

- 静态镜像没有 Functions，推荐网站请求发往主站 `https://nav.imbingo.top/api/submit`
- Settings → Pages → Source：GitHub Actions
- Settings → Environments → github-pages → Deployment branches：允许 `main`。这里原先只允许 `master`，不改的话发布任务会失败（构建和校验不受影响）
- 工作流：[deploy-pages.yml](../.github/workflows/deploy-pages.yml)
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
