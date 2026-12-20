import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./config";

// supabase-js is loaded on demand so anonymous visitors never download it.
let client: Promise<SupabaseClient> | undefined;

export function getSupabase(): Promise<SupabaseClient> {
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "implicit",
      },
    }),
  );
  return client;
}

const storageKey = "sb-" + new URL(supabaseUrl).hostname.split(".")[0] + "-auth-token";

// True when this browser may hold a session or is returning from an auth link.
export function mayHaveSession(): boolean {
  try {
    if (/access_token=|error_description=/.test(location.hash)) return true;
    return localStorage.getItem(storageKey) !== null;
  } catch {
    return false;
  }
}

const messages: [RegExp, string][] = [
  [/invalid login credentials/i, "邮箱或密码不正确"],
  [/user already registered/i, "该邮箱已注册，请直接登录"],
  [/password should be at least|weak password/i, "密码至少 8 位"],
  [/unable to validate email|invalid email/i, "邮箱格式不正确"],
  [/rate limit|too many|security purposes/i, "操作太频繁，请稍后再试"],
  [/favorite_limit_reached/i, "收藏数量已达上限"],
  [/new password should be different/i, "新密码不能与旧密码相同"],
  [/user is banned|user_banned/i, "该账号已被停用"],
  [/cannot_(ban|delete)_admin/i, "不能封禁或删除管理员账号"],
  [/forbidden|row-level security|permission denied/i, "没有管理权限"],
  [/sites_group_id_url_key/i, "这个分组里已经有该网址"],
  [/sites_url_check/i, "网址需以 http:// 或 https:// 开头"],
  [/site_groups_category_id_slug_key/i, "这个分类里已经有该标识"],
  [/site_groups_category_id_title_key/i, "这个分类里已经有同名分组"],
  [/site_groups_slug_check/i, "标识只能用小写字母、数字和连字符，且以字母开头"],
  [/site_groups_description_check/i, "简介不超过 300 字"],
  [/failed to fetch|network/i, "网络连接失败，请稍后重试"],
];

export function friendlyError(error: unknown): string {
  const text =
    error && typeof error === "object" && "message" in error
      ? String(error.message)
      : String(error ?? "");
  return messages.find(([pattern]) => pattern.test(text))?.[1] ?? "操作失败，请稍后重试";
}
