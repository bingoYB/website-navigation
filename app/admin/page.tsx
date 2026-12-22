import type { Metadata } from "next";
import Admin from "@/components/Admin";
import Vista from "@/components/Vista";

// Private console: the page shell is static, every read and write is checked
// by Supabase (RLS + admin-only RPCs), and search engines are kept out.
export const metadata: Metadata = {
  title: "管理后台 · 仙人指路",
  description: "仙人指路管理后台",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div className="wrap admin">
      <Vista />
      <header className="masthead">
        <div className="masthead-title">
          <h1>管理后台</h1>
        </div>
      </header>
      <Admin />
    </div>
  );
}
