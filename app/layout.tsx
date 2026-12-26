import { preload } from "react-dom";
import Layout from "@/components/Layout";
import Analytics from "@/components/Analytics";
import { menu, often } from "@/data";
import { assetPath } from "@/utils/assetPath";
import painting from "@/public/img/shanshui.webp";
import smallPainting from "@/public/img/shanshui-small.webp";
import { bootScript } from "@/utils/sky";
import { retryScript } from "@/utils/retryScript";
import "./index.css";
import "@/styles/shell.css";
import "@/styles/scene.css";
import "@/styles/directory.css";
import "@/styles/pages.css";
import "@/styles/form.css";
import "@/styles/footer.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The largest element of every page is named only in the styles: without this
  // it waits for them, and then for the scripts.
  const urgent = { as: "image", fetchPriority: "high" } as const;
  preload(painting.src, { ...urgent, media: "(min-width: 901px)" });
  preload(smallPainting.src, { ...urgent, media: "(max-width: 900px)" });
  return (
    <html lang="zh-CN" data-scroll-behavior="smooth" suppressHydrationWarning>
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
            __html: bootScript,
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: retryScript }} />
      </head>
      {/* Clarity must not receive the text of any page, see utils/clarity.ts. */}
      <body data-clarity-mask="true">
        <Layout menu={menu} favorites={often.flatMap((group) => group.item)}>
          {children}
        </Layout>
        <Analytics />
      </body>
    </html>
  );
}
