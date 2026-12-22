"use client";
import * as m from "motion/react-m";
import { useEffect, useState } from "react";
import type { Heading } from "@/utils/outline";

/** Table of contents in the page margin; the mark follows the scroll. */
export default function Toc({ items }: { items: Heading[] }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const update = () => {
      const root = document.documentElement;
      const end = window.innerHeight + window.scrollY >= root.scrollHeight - 2;
      let index = 0;
      items.forEach(({ id }, i) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= 150) index = i;
      });
      setActive(end && window.scrollY > 0 ? items.length - 1 : index);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items]);
  if (items.length < 2) return null;
  return (
    <nav className="toc" aria-label="本页目录">
      <p>目录</p>
      <ol>
        {items.map(({ id, text }, i) => (
          <li key={id}>
            <a
              href={"#" + id}
              aria-current={active === i ? "location" : undefined}
            >
              {active === i && (
                <m.i className="toc-mark" layoutId="toc" aria-hidden="true" />
              )}
              {text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
