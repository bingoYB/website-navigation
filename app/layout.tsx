import Layout from "@/components/Layout";
import Analytics from "@/components/Analytics";
import { menu, often } from "@/data";
import { assetPath } from "@/utils/assetPath";
import "./index.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <link
          rel="icon"
          type="image/png"
          href={assetPath("/img/favicon.png")}
        />
        <link
          rel="icon"
          type="image/svg+xml"
          href={assetPath("/brand/mountain.svg")}
        />
        <link
          rel="apple-touch-icon"
          href={assetPath("/brand/apple-touch-icon.png")}
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{const d=document.documentElement.dataset;if(localStorage.theme==="dark")d.theme="dark";if(localStorage.compact==="yes")d.compact="yes";if(localStorage.motion==="reduce")d.motion="reduce"}catch{}',
          }}
        />
      </head>
      <body>
        <Layout menu={menu} favorites={often.flatMap((group) => group.item)}>
          {children}
        </Layout>
        <Analytics />
      </body>
    </html>
  );
}
