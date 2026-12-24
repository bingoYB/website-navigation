#!/usr/bin/env node
// One-time setup for the "recommend a site" endpoint (worker/submit.ts).
// Run it yourself after the first deployment: node scripts/setup-secrets.mjs
//
// It creates or reuses a Cloudflare Turnstile widget, asks for a GitHub
// fine-grained token (hidden input), and stores both as secrets of the Worker
// named in wrangler.jsonc. The token comes second, so that a failed connection
// to Cloudflare shows up before anything is pasted. No secret is printed or
// written to disk. Requires `wrangler login` with the account that owns the
// Worker.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import readline from "node:readline";
import ts from "typescript";

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || "b9fa89162190f811c65d656d14bb00f7";
// TypeScript's reader accepts the comments in wrangler.jsonc.
const { config, error } = ts.readConfigFile("wrangler.jsonc", ts.sys.readFile);
if (error) throw new Error("无法读取 wrangler.jsonc，请在仓库根目录运行");
const worker = config.name;
const repo = config.vars.GITHUB_REPO;
const widgetName = "website-navigation-submit";
// Where the form may be used. The Worker's workers.dev address is added below.
const domains = ["nav.imbingo.top", "localhost"];

// The connection to Cloudflare can fail now and then, so try a few times.
async function retry(label, run, attempts = 5) {
  for (let i = 1; ; i++) {
    try {
      return await run();
    } catch (error) {
      if (i === attempts) throw error;
      console.log(`   ${label}失败，重试 ${i}/${attempts - 1}…`);
      await new Promise((resolve) => setTimeout(resolve, 1000 * i));
    }
  }
}

// Input goes through stdin, so secrets never appear in the process list.
const wrangler = (args, input = "") =>
  retry("wrangler " + args[0] + " ", () =>
    execFileSync("npx", ["--yes", "wrangler", ...args], {
      input,
      stdio: "pipe",
      timeout: 45_000,
      env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: accountId, WRANGLER_HIDE_BANNER: "true" },
    }),
  );

async function cloudflareToken() {
  if (process.env.CLOUDFLARE_API_TOKEN) return process.env.CLOUDFLARE_API_TOKEN;
  // Refresh the OAuth token that `wrangler login` stored.
  await wrangler(["whoami"]);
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
  const request = async () => {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}${path}`,
      {
        ...init,
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(15_000),
      },
    );
    return response.json();
  };
  // A repeated POST could create a second widget.
  const body = await (init.method === "POST" ? request() : retry("连接 Cloudflare ", request));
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

console.log("正在检查 Cloudflare 登录…");
const token = await cloudflareToken();

console.log("1/3 Cloudflare Turnstile");
const { subdomain } = await cf(token, "/workers/subdomain");
domains.push(`${worker}.${subdomain}.workers.dev`);
const widgets = await cf(token, "/challenges/widgets?per_page=100");
let widget = widgets.find((w) => w.name === widgetName);
if (!widget) {
  widget = await cf(token, "/challenges/widgets", {
    method: "POST",
    body: JSON.stringify({ name: widgetName, domains, mode: "managed", region: "world" }),
  });
  console.log("   ✓ 已创建人机验证组件");
} else {
  // Keep the domains it already serves, such as an earlier deployment.
  const merged = [...new Set([...widget.domains, ...domains])];
  if (merged.length > widget.domains.length)
    await cf(token, "/challenges/widgets/" + widget.sitekey, {
      method: "PUT",
      body: JSON.stringify({ name: widget.name, mode: widget.mode, domains: merged }),
    });
  console.log("   ✓ 复用已有人机验证组件，允许的域名：" + merged.join(", "));
}
const detail = await cf(token, "/challenges/widgets/" + widget.sitekey);

console.log("2/3 GitHub token");
console.log(
  "   在浏览器中创建 fine-grained token：仓库只选 " + repo + "，权限 Issues: Read and write。",
);
console.log("   https://github.com/settings/personal-access-tokens/new");
const githubToken = await askHidden("   粘贴 token（输入不会显示）：");
const check = await retry("连接 GitHub ", () =>
  fetch("https://api.github.com/repos/" + repo, {
    headers: {
      Authorization: "Bearer " + githubToken,
      "User-Agent": "website-navigation-setup",
      Accept: "application/vnd.github+json",
    },
    signal: AbortSignal.timeout(15_000),
  }),
);
if (!check.ok) throw new Error("GitHub token 无法访问 " + repo + "（HTTP " + check.status + "）");
console.log("   ✓ token 可以访问仓库");

console.log("3/3 Worker 密钥");
const secrets = {
  GITHUB_TOKEN: githubToken,
  TURNSTILE_SECRET_KEY: detail.secret,
  TURNSTILE_SITE_KEY: detail.sitekey,
};
await wrangler(["secret", "bulk", "--name", worker], JSON.stringify(secrets));
console.log("   ✓ 已写入 " + Object.keys(secrets).join(", ") + "，立即生效");
console.log("完成。");
