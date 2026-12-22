// Public client configuration. These values ship to every browser, so only
// publishable keys belong here. Secrets live in Cloudflare Pages settings.
export const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://krrmxshtpajvvpuxddvw.supabase.co";

export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_dQscRtRhDPpVgLjbS4T88g_L1ra3dkC";

// Pages Functions run on the site's own origin. Set another origin only for a
// copy hosted without them; functions/api/submit.ts must allow that copy.
export const apiBase = process.env.NEXT_PUBLIC_API_BASE ?? "";

export const repoUrl = "https://github.com/bingoYB/website-navigation";
