"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { isSlash } from "@/utils/keyBoard";

const Palette = dynamic(() => import("./Palette"), { ssr: false });
const event = "open-palette";

/** Opens the ⌘K command palette from anywhere. */
export const openPalette = () => window.dispatchEvent(new Event(event));

/** Listens for the shortcut; the palette itself loads on first use. */
export default function PaletteHost({
  menu,
}: {
  menu: { id: string; title: string }[];
}) {
  const [used, setUsed] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => {
      setUsed(true);
      setOpen(true);
    };
    const shortcut = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      const command =
        (e.metaKey || e.ctrlKey) &&
        !e.shiftKey &&
        !e.altKey &&
        e.key.toLowerCase() === "k";
      // The home page search box owns "/" there.
      const slash = isSlash(e) && !document.getElementById("search");
      if (!command && !slash) return;
      if (command && document.querySelector("dialog.palette[open]")) {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (document.querySelector("dialog[open], .sidebar[aria-modal]")) return;
      e.preventDefault();
      // Pages with a filter of their own give it the "/" key.
      const filter = document.querySelector<HTMLInputElement>("[data-slash]");
      if (slash && filter) {
        filter.focus();
        filter.select();
        return;
      }
      show();
    };
    window.addEventListener(event, show);
    document.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener(event, show);
      document.removeEventListener("keydown", shortcut);
    };
  }, []);
  return used ? (
    <Palette open={open} close={() => setOpen(false)} menu={menu} />
  ) : null;
}
