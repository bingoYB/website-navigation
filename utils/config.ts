// Public client configuration. These values ship to every browser, so only
// publishable keys belong here. Secrets live in Cloudflare Pages settings.
export const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://krrmxshtpajvvpuxddvw.supabase.co";

export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_dQscRtRhDPpVgLjbS4T88g_L1ra3dkC";

// Pages Functions only run on Cloudflare. Mirrors (GitHub Pages) call the main site.
export const apiBase =
  process.env.NEXT_PUBLIC_API_BASE ??
  (process.env.NEXT_PUBLIC_BASE_PATH ? "https://nav.imbingo.top" : "");

export const repoUrl = "https://github.com/bingoYB/website-navigation";
