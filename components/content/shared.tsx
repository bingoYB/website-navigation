import Link from "next/link";
import { CircleHelp } from "lucide-react";
import type { Faq } from "@/data/content";
import { origin } from "@/utils/seo";
import "@/styles/content.css";

type Crumb = { name: string; path: string };

/** Visible breadcrumb, matching the BreadcrumbList that PageData emits. */
export function Crumbs({
  parents,
  current,
}: {
  parents: Crumb[];
  current: string;
}) {
  return (
    <nav aria-label="面包屑">
      {parents.map((crumb) => (
        <span key={crumb.path}>
          <Link href={crumb.path}>{crumb.name}</Link> /{" "}
        </span>
      ))}
      <span aria-current="page">{current}</span>
    </nav>
  );
}

export function Day({ value }: { value: string }) {
  const [year, month, day] = value.split("-").map(Number);
  return (
    <time dateTime={value}>
      {year} 年 {month} 月 {day} 日
    </time>
  );
}

export function FaqSection({ items }: { items: Faq[] }) {
  if (!items.length) return null;
  return (
    <section className="content-faq" aria-labelledby="faq-heading">
      <h2 id="faq-heading">
        <CircleHelp />
        常见问题
      </h2>
      <dl>
        {items.map(({ q, a }) => (
          <div key={q}>
            <dt>{q}</dt>
            <dd>{a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** FAQ as a schema.org FAQPage, attached to the page through hasPart. */
export function faqPart(url: string, items: Faq[]) {
  if (!items.length) return undefined;
  return [
    {
      "@type": "FAQPage",
      "@id": url + "#faq",
      mainEntity: items.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ];
}

export const publisher = {
  "@type": "Organization",
  "@id": origin + "/#organization",
  name: "仙人指路",
  url: origin + "/",
};
