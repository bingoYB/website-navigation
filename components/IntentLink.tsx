"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * Link that fetches its page when it is about to be used. By default Next
 * fetches every visible link's page, which for the rail alone would add 160 KB
 * to each first visit, competing with the page itself.
 */
export default function IntentLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & { href: string }) {
  const router = useRouter();
  const fetchPage = () => router.prefetch(href);
  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onPointerEnter={fetchPage}
      onFocus={fetchPage}
    />
  );
}
