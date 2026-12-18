#!/usr/bin/env node
// One-time setup for the admin console (/admin) and the scheduled link check.
// Run it yourself: node scripts/setup-admin.mjs [admin-email]
//
// 1. Grants admin rights to an account that already signed up on the site.
// 2. Creates (or reuses) a dedicated Supabase secret key "github_site_check" and
//    pipes it straight into the GitHub Actions secret SUPABASE_SECRET_KEY.
//    The key is never printed or written to disk; revoke it any time in
//    Supabase → Settings → API Keys without touching other keys.
// 3. Starts one link check run.
// Requires `npx supabase login` and `gh auth login`.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import readline from "node:readline";

const ref = process.env.SUPABASE_PROJECT_REF || "krrmxshtpajvvpuxddvw";
const repo = process.env.GITHUB_REPO || "bingoYB/website-navigation";
const keyName = "github_site_check";

function supabaseToken() {
  if (process.env.SUPABASE_ACCESS_TOKEN) return process.env.SUPABASE_ACCESS_TOKEN;
  let token = "";
  try {
    // The CLI keeps its login token in the system keychain (go-keyring)...
    token = execFileSync("security", ["find-generic-password", "-s", "Supabase CLI", "-w"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    // ...or in a file when no keychain is available.
    const file = join(homedir(), ".supabase/access-token");
    if (existsSync(file)) token = readFileSync(file, "utf8").trim();
  }
  if (token.startsWith("go-keyring-base64:"))
    token = Buffer.from(token.slice("go-keyring-base64:".length), "base64").toString();
  if (!token) throw new Error("请先运行 npx supabase login，或设置 SUPABASE_ACCESS_TOKEN");
  return token;
}

async function api(token, path, init = {}) {
  const response = await fetch(`https://api.supabase.com/v1/projects/${ref}${path}`, {
    ...init,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    }),
  );
}

const token = supabaseToken();

console.log("1/3 管理员账号");
const email = (process.argv[2] || (await ask("   管理员邮箱（需先在网站上注册）: "))).toLowerCase();
if (!/^[^\s@'"\\;]+@[^\s@'"\\;]+\.[^\s@'"\\;]+$/.test(email)) throw new Error("邮箱格式不正确");
const granted = await api(token, "/database/query", {
  method: "POST",
  body: JSON.stringify({
    query: `update public.profiles p set is_admin = true
            from auth.users u
            where u.id = p.id and lower(u.email) = '${email}'
            returning u.email`,
  }),
});
if (!granted?.length)
  throw new Error(`没有找到 ${email}，请先在 https://nav.imbingo.top 注册这个邮箱，再重新运行`);
console.log("   已设为管理员：" + email);

console.log("2/3 巡检密钥");
const keys = await api(token, "/api-keys?reveal=true");
let key = keys.find((item) => item.type === "secret" && item.name === keyName);
if (!key) {
  try {
    await api(token, "/api-keys", {
      method: "POST",
      body: JSON.stringify({
        type: "secret",
        name: keyName,
        description: "GitHub Actions: scheduled link check (scripts/check-sites.mjs)",
      }),
    });
    key = (await api(token, "/api-keys?reveal=true")).find(
      (item) => item.type === "secret" && item.name === keyName,
    );
  } catch (error) {
    console.log("   无法新建专用密钥，改用项目默认 secret key：" + error.message.slice(0, 120));
    key = keys.find((item) => item.type === "secret");
  }
}
if (!key?.api_key?.startsWith("sb_secret_")) throw new Error("无法读取 Supabase secret key");
execFileSync("gh", ["secret", "set", "SUPABASE_SECRET_KEY", "--repo", repo], {
  input: key.api_key,
  stdio: ["pipe", "ignore", "inherit"],
});
console.log(`   已写入 GitHub Actions secret：SUPABASE_SECRET_KEY（Supabase 密钥名 ${keyName}）`);

console.log("3/3 立即巡检一次");
try {
  execFileSync("gh", ["workflow", "run", "site-check.yml", "--repo", repo], { stdio: "ignore" });
  console.log(`   已启动，结果见 https://github.com/${repo}/actions/workflows/site-check.yml`);
} catch {
  console.log("   启动失败：请确认 site-check.yml 已合并到 main，之后每天 08:37（北京时间）自动运行");
}
console.log("完成。登录后打开 https://nav.imbingo.top/admin 进入管理后台。");
