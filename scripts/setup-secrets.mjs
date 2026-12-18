#!/usr/bin/env node
// One-time setup for the "recommend a site" endpoint (functions/api/submit.ts).
// Run it yourself: node scripts/setup-secrets.mjs
//
// It asks for a GitHub fine-grained token (hidden input), creates or reuses a
// Cloudflare Turnstile widget, and stores everything as Cloudflare Pages
// variables for both production and preview. No secret is printed or written
// to disk. Requires `wrangler login` with the account that owns the project.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import readline from "node:readline";

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || "b9fa89162190f811c65d656d14bb00f7";
const project = process.env.PAGES_PROJECT || "website-navigation";
const repo = process.env.GITHUB_REPO || "bingoYB/website-navigation";
const widgetName = "website-navigation-submit";
const domains = [
  "nav.imbingo.top",
  "website-navigation-e4h.pages.dev",
  "bingoyb.github.io",
  "localhost",
];
const publicVars = {
  SUPABASE_URL: "https://krrmxshtpajvvpuxddvw.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_dQscRtRhDPpVgLjbS4T88g_L1ra3dkC",
};

function cloudflareToken() {
  if (process.env.CLOUDFLARE_API_TOKEN) return process.env.CLOUDFLARE_API_TOKEN;
  // Refresh the OAuth token that `wrangler login` stored.
  execFileSync("npx", ["--yes", "wrangler", "whoami"], { stdio: "ignore" });
  const candidates = [
    join(homedir(), "Library/Preferences/.wrangler/config/default.toml"),
    join(homedir(), ".config/.wrangler/config/default.toml"),
    join(homedir(), ".wrangler/config/default.toml"),
  ];
  const file = candidates.find(existsSync);
  const token = file && readFileSync(file, "utf8").match(/oauth_token\s*=\s*"([^"]+)"/)?.[1];
  if (!token) throw new Error("请先运行 npx wrangler login，或设置 CLOUDFLARE_API_TOKEN");
  return token;
}

async function cf(token, path, init = {}) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}${path}`,
    {
      ...init,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
    },
  );
  const body = await response.json();
  if (!body.success) throw new Error(path + ": " + JSON.stringify(body.errors));
  return body.result;
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (text) => {
      if (text.startsWith(question)) process.stdout.write(question);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

const token = cloudflareToken();

console.log("1/3 GitHub token");
console.log(
  "   在浏览器中创建 fine-grained token：仓库只选 " + repo + "，权限 Issues: Read and write。",
);
console.log("   https://github.com/settings/personal-access-tokens/new");
const githubToken = await askHidden("   粘贴 token（输入不会显示）：");
const check = await fetch("https://api.github.com/repos/" + repo, {
  headers: {
    Authorization: "Bearer " + githubToken,
    "User-Agent": "website-navigation-setup",
    Accept: "application/vnd.github+json",
  },
});
if (!check.ok) throw new Error("GitHub token 无法访问 " + repo + "（HTTP " + check.status + "）");
console.log("   ✓ token 可以访问仓库");

console.log("2/3 Cloudflare Turnstile");
const widgets = await cf(token, "/challenges/widgets?per_page=100");
let widget = widgets.find((w) => w.name === widgetName);
if (!widget) {
  widget = await cf(token, "/challenges/widgets", {
    method: "POST",
    body: JSON.stringify({ name: widgetName, domains, mode: "managed", region: "world" }),
  });
  console.log("   ✓ 已创建人机验证组件");
} else {
  console.log("   ✓ 复用已有人机验证组件");
}
const detail = await cf(token, "/challenges/widgets/" + widget.sitekey);

console.log("3/3 Cloudflare Pages 变量（生产 + 预览）");
const vars = {
  GITHUB_TOKEN: { type: "secret_text", value: githubToken },
  TURNSTILE_SECRET_KEY: { type: "secret_text", value: detail.secret },
  TURNSTILE_SITE_KEY: { type: "plain_text", value: detail.sitekey },
  ...Object.fromEntries(
    Object.entries(publicVars).map(([k, v]) => [k, { type: "plain_text", value: v }]),
  ),
};
await cf(token, "/pages/projects/" + project, {
  method: "PATCH",
  body: JSON.stringify({
    deployment_configs: { production: { env_vars: vars }, preview: { env_vars: vars } },
  }),
});
console.log("   ✓ 已写入 " + Object.keys(vars).join(", "));

const [latest] = await cf(token, "/pages/projects/" + project + "/deployments?env=production&per_page=1");
if (latest) {
  await cf(token, `/pages/projects/${project}/deployments/${latest.id}/retry`, { method: "POST" });
  console.log("   ✓ 已重新部署生产环境，变量约 1–2 分钟后生效");
}
console.log("完成。");
