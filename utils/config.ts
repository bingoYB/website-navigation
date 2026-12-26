// Public client configuration. These values ship to every browser, so only
// publishable keys belong here. Secrets are stored in Cloudflare.
export const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://krrmxshtpajvvpuxddvw.supabase.co";

export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_dQscRtRhDPpVgLjbS4T88g_L1ra3dkC";

// The Worker answers /api on the site's own origin. Set another origin only for
// a copy hosted without it; worker/submit.ts must allow that copy.
export const apiBase = process.env.NEXT_PUBLIC_API_BASE ?? "";

// Microsoft Clarity project. Empty: Clarity is never loaded.
export const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID ?? "zyw29tcbqr";

export const repoUrl = "https://github.com/bingoYB/website-navigation";
