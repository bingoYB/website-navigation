"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * Link that fetches its page when it is about to be used. By default Next
 * fetches the page of every visible link at once, competing with the page
 * itself. The pages of the rail follow later (Layout/useWarmPages.ts).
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
