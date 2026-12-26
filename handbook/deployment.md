# 发布与构建

本文说明网站的发布分支与 Cloudflare Workers 设置，以及本地构建和校验导出产物的方法。

## 发布分支

网站 [nav.imbingo.top](https://nav.imbingo.top/) 部署在 Cloudflare Workers，通过 Git 集成从 main 自动发布。

GitHub Actions 在 PR 和 main 更新时运行检查、测试和完整构建（[validate.yml](../.github/workflows/validate.yml)），不负责发布。docs 是导出目录，已加入忽略规则；生成文件无需提交。仓库只长期保留 main 分支；原来的 master、cloud-page 等旧分支已于 2026-12-22 删除，提交都在 main 的历史里。

### Cloudflare Workers 设置

运行时配置在 [wrangler.jsonc](../wrangler.jsonc)：静态目录 `docs`、404 页面、公开变量和日志。静态文件直接由 Cloudflare 返回；[worker/index.ts](../worker/index.ts) 只处理 `/api/submit`、`/api/consult`、`/mcp`，以及没有匹配文件的地址。在地址栏直接打开不存在的地址（包括这三个）时，由 Cloudflare 直接返回 404 页面。

控制台里的构建设置：

- 生产分支：main
- 构建命令：npm test -- --runInBand && npm run build && npm run verify:export
- 部署命令：npx wrangler deploy
- 预览命令（其他分支）：npx wrangler preview
- NEXT_PUBLIC_BASE_PATH 留空
- 密钥：GITHUB_TOKEN、TURNSTILE_SECRET_KEY、TURNSTILE_SITE_KEY，由 `node scripts/setup-secrets.mjs` 写入，之后的部署不会清除
- 域名在 Settings → Domains & Routes 绑定，不写进 wrangler.jsonc：fork 可以直接部署，自动部署也不会改动正式域名的 DNS。已有同名 DNS 记录时，Cloudflare 会拒绝绑定，要先删除那条记录
- 发布出错时，用 `npx wrangler rollback` 退回上一个版本。不能退回到 Durable Object 上线之前的版本，见「[绑定](#绑定)」

### 绑定

[AI 功能](backend.md#ai-功能)用到四个绑定，都写在 wrangler.jsonc，由 `npx wrangler deploy` 自动创建，不用在控制台操作，fork 也一样。

| 绑定 | 类型 | 用途 |
| --- | --- | --- |
| `AI` | Workers AI | 问仙人的两个模型 |
| `CONSULTANT` | Durable Object（SQLite） | 问仙人的每日计数、用量和目录向量 |
| `CONSULT_LIMIT` | 限流 | 问仙人，每个访客每分钟 5 次 |
| `MCP_LIMIT` | 限流 | `/mcp`，每个访客每分钟 120 次 |

- 首次部署会新建一个 Durable Object 命名空间 `Consultant`。Cloudflare 不允许版本回滚跨过它的创建，要撤掉相关功能，请改代码后重新部署。
- 声明 Durable Object 用的是 `exports`，`npx wrangler versions upload` 不支持它。预览命令要用 `npx wrangler preview`。
- `previews` 是空的：分支预览没有任何绑定和变量，问仙人显示为未开放；`/mcp` 可用，查的是构建时的快照，不限流。
- 改限流的次数时，`namespace_id` 保持不变；它在同一个 Cloudflare 账号里不能重复。

响应头在 [public/_headers](../public/_headers)，只作用于静态文件。`/_next/static/` 下的文件名带内容哈希，浏览器长期缓存；图标缓存 7 天；站内跳转用的 `.txt` 数据加 `X-Robots-Tag: noindex`，避免和网页重复收录。`X-Content-Type-Options` 和 `Referrer-Policy` 也在这里设置，Workers 不会自动添加。

带参数的路由（`app/` 里的 `[tab]`、`[slug]`），站内跳转数据的文件名含有 `$`，Cloudflare 会先跳转到编码后的地址，多一次往返。[public/_redirects](../public/_redirects) 直接返回文件；新增这类路由时补一行，测试会检查。

发布切换的瞬间，新页面引用的脚本可能还取不到。`_headers` 的缓存规则对 404 同样生效，浏览器会把这个 404 保存一年，页面一直没有反应，所以 Worker 把 404 改成 `no-store`。页面头部的 [utils/retryScript.ts](../utils/retryScript.ts) 会重新获取没有加载成功的脚本和样式，成功后刷新页面，同一个标签页最多刷新三次；网络不稳定时也靠它恢复。

## 本地开发与验证

~~~sh
nvm use
npm ci
npm run dev
~~~

使用 Node 22。提交前执行 `npm run lint`、`npm run typecheck` 和 `npm test -- --runInBand`。Next.js 在 `npm run build` 时直接导出到 docs。根路径构建后可通过 `npm start` 在 3009 端口预览页面，或用 `npm run worker:dev` 连同响应头、404 页面、推荐接口和 `/mcp` 一起预览。

构建并校验导出产物：

~~~sh
npm run build
npm run verify:export
~~~

代码仍然支持部署在子路径下：构建和校验时都设置 NEXT_PUBLIC_BASE_PATH（例如 `/website-navigation`）。页面中的静态资源统一通过 assetPath 生成路径，CSS 图片由 Next.js 打包。目前没有站点使用子路径，CI 也不检查这种构建。
