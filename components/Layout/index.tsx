"use client";
import { Favorites } from "../Favorites";
import { AuthProvider, useAuth } from "../Account";
import Submit, { openSubmit } from "../Submit";
import AdSlot from "../AdSlot";
import { useLiveMenu, useLoadCatalog } from "@/state/catalog";
import type { Site } from "@/data/schema";
import Link from "next/link";
import Image from "next/image";
import { useParams, usePathname } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Menu as MenuIcon,
  X,
  ChevronDown,
  Star,
  Settings,
  House,
  BookOpen,
  Coffee,
  Clapperboard,
  Wrench,
  Sparkles,
  CodeXml,
  Palette,
  Newspaper,
  Moon,
  Sun,
  ArrowUp,
  ArrowUpRight,
  Folder,
  Send,
  UserRound,
  Layers,
  FileText,
} from "lucide-react";
import { assetPath } from "@/utils/assetPath";
import { railCurrent } from "@/utils/railCurrent";
import { GithubMark } from "../SiteIcon";

export type Menu = typeof import("@/data").menu;
const icons = {
  home: House,
  ai: Sparkles,
  dev: CodeXml,
  design: Palette,
  tools: Wrench,
  study: BookOpen,
  news: Newspaper,
  life: Coffee,
  films: Clapperboard,
};
// Content sections live outside the catalog menu.
const sections = [
  { id: "topics", title: "专题", Icon: Layers },
  { id: "articles", title: "文章", Icon: FileText },
];

function toggleTheme(event: React.MouseEvent<HTMLButtonElement>) {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  const apply = () => {
    root.dataset.theme = theme;
  };
  if (
    root.dataset.motion !== "reduce" &&
    document.startViewTransition &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const rect = event.currentTarget.getBoundingClientRect();
    root.style.setProperty(
      "--origin",
      rect.left + rect.width / 2 + "px " + (rect.top + rect.height / 2) + "px",
    );
    document.startViewTransition(apply);
  } else apply();
  try {
    localStorage.setItem("theme", theme);
  } catch {}
}

function Brand() {
  return (
    <Link href="/" className="brand" aria-label="仙人指路">
      <Image
        src={assetPath("/brand/mountain.svg")}
        width={42}
        height={42}
        alt=""
        unoptimized
      />
      <span aria-hidden="true" />
    </Link>
  );
}

function ThemeButton() {
  return (
    <button
      className="icon"
      aria-label="切换明暗主题"
      title="切换明暗主题"
      onClick={toggleTheme}
    >
      <Moon className="moon" />
      <Sun className="sun" />
    </button>
  );
}

function preference(key: "compact" | "motion", value: string) {
  document.documentElement.dataset[key] = value;
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function AccountRow() {
  const { user, ready, openAccount } = useAuth();
  const label = user ? "我的账号" : "登录";
  return (
    <div className="rail-row">
      <button
        className="rail-action"
        aria-label={label}
        title={user?.email ?? label}
        onClick={() => openAccount()}
        aria-busy={!ready}
      >
        <UserRound size={19} />
        <span>{user ? (user.email?.split("@")[0] ?? label) : label}</span>
      </button>
    </div>
  );
}

export default function Layout({
  children,
  menu: snapshotMenu,
  favorites,
}: {
  children: React.ReactNode;
  menu: Menu;
  favorites: Site[];
}) {
  useLoadCatalog();
  const menu = useLiveMenu(snapshotMenu);
  const { tab } = useParams();
  const pathname = usePathname();
  const current = railCurrent(pathname);
  const [up, setUp] = useState(false);
  useEffect(() => {
    const scroll = () => setUp(window.scrollY > 520);
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  const [drawer, setDrawer] = useState(false);
  const [expanded, setExpanded] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const settings = useRef<HTMLDialogElement>(null);
  const motion = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const mobile = matchMedia("(max-width: 900px)");
    const reset = () => setDrawer(false);
    mobile.addEventListener("change", reset);
    window.addEventListener("popstate", reset);
    return () => {
      mobile.removeEventListener("change", reset);
      window.removeEventListener("popstate", reset);
    };
  }, []);
  useEffect(() => {
    if (!drawer) return;
    close.current?.focus();
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !settings.current?.open) setDrawer(false);
    };
    document.addEventListener("keydown", dismiss);
    const opener = trigger.current;
    return () => {
      document.removeEventListener("keydown", dismiss);
      opener?.focus({ preventScroll: true });
    };
  }, [drawer]);
  return (
    <AuthProvider>
      <aside
        id="sidebar"
        className="sidebar"
        aria-label="网站导航"
        role={drawer ? "dialog" : undefined}
        aria-modal={drawer || undefined}
        data-open={drawer}
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setDrawer(false);
        }}
      >
        <div className="rail-head">
          <Brand />
          <button
            ref={close}
            className="icon mobile-only"
            aria-label="关闭导航"
            onClick={() => setDrawer(false)}
          >
            <X />
          </button>
        </div>
        <button
          className="fold"
          onClick={() =>
            preference(
              "compact",
              document.documentElement.dataset.compact === "yes" ? "no" : "yes",
            )
          }
        >
          <span title="收起侧栏">
            <PanelLeftClose size={17} />
            <span className="sr-only">收起侧栏</span>
          </span>
          <span title="展开侧栏">
            <PanelLeftOpen size={17} />
            <span className="sr-only">展开侧栏</span>
          </span>
        </button>
        <nav aria-label="主导航" className="rail-nav">
          {menu.map(({ id, title, sub }) => {
            const Icon = icons[id] ?? Folder;
            const href = id === "home" ? "/" : "/nav/" + id;
            const open = expanded === id;
            return (
              <div key={id}>
                <div className="rail-row">
                  <Link
                    href={href}
                    aria-current={current === id ? "page" : undefined}
                    title={title}
                    aria-label={title}
                  >
                    <Icon size={19} />
                    <span>{title}</span>
                  </Link>
                  {!!sub.length && (
                    <button
                      aria-label={title + "子分类"}
                      aria-expanded={open}
                      aria-controls={"group-" + id}
                      onClick={() => setExpanded(open ? undefined : id)}
                    >
                      <ChevronDown size={16} />
                    </button>
                  )}
                </div>
                {!!sub.length && (
                  <div className="rail-group" id={"group-" + id} inert={!open}>
                    <div>
                      {sub.map(({ title: label, anchor }) => (
                        <Link
                          key={anchor}
                          href={href + "#" + anchor}
                          prefetch={false}
                          onClick={() => {
                            if (tab === id)
                              window.dispatchEvent(
                                new CustomEvent("jump-group", {
                                  detail: anchor,
                                }),
                              );
                          }}
                        >
                          {label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {sections.map(({ id, title, Icon }) => (
            <div className="rail-row" key={id}>
              <Link
                href={"/" + id}
                aria-current={current === id ? "page" : undefined}
                title={title}
                aria-label={title}
              >
                <Icon size={19} />
                <span>{title}</span>
              </Link>
            </div>
          ))}
          <div className="rail-row saved">
            <Link
              href="/me"
              aria-current={current === "me" ? "page" : undefined}
              aria-label="我的收藏"
              title="我的收藏"
            >
              <Star size={19} />
              <span>我的收藏</span>
            </Link>
          </div>
          <div className="rail-row">
            <button
              className="rail-action"
              aria-label="推荐网站"
              title="推荐网站"
              onClick={openSubmit}
            >
              <Send size={19} />
              <span>推荐网站</span>
            </button>
          </div>
          <AccountRow />
        </nav>
        <AdSlot id="sidebar-foot" />
        <div className="actions">
          <ThemeButton />
          <button
            className="icon"
            title="显示设置"
            aria-label="显示设置"
            onClick={() => {
              motion.current.checked =
                document.documentElement.dataset.motion === "reduce";
              settings.current.showModal();
            }}
          >
            <Settings />
          </button>
          <a
            className="icon"
            aria-label="GitHub 项目"
            title="GitHub 项目"
            href="https://github.com/bingoYB/website-navigation"
            target="_blank"
            rel="noreferrer"
          >
            <GithubMark />
          </a>
        </div>
        <dialog
          ref={settings}
          aria-labelledby="settings-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) settings.current.close();
          }}
        >
          <div className="dialog-body">
            <div className="section-head">
              <h2 id="settings-title">显示设置</h2>
              <button
                className="icon"
                aria-label="关闭设置"
                onClick={() => settings.current.close()}
              >
                <X />
              </button>
            </div>
            <label className="motion-setting">
              减少动态效果
              <input
                ref={motion}
                type="checkbox"
                onChange={(e) =>
                  preference("motion", e.target.checked ? "reduce" : "auto")
                }
              />
            </label>
          </div>
        </dialog>
      </aside>
      <div
        className="scrim"
        aria-hidden="true"
        onClick={() => setDrawer(false)}
      />
      <div className="workspace" inert={drawer}>
        <header
          className={"mobile-only " + (pathname === "/" ? "home-bar" : "")}
        >
          <button
            ref={trigger}
            className="icon"
            aria-label="打开导航"
            aria-controls="sidebar"
            aria-expanded={drawer}
            onClick={() => setDrawer(true)}
          >
            <MenuIcon />
          </button>
          <Brand />
          <ThemeButton />
        </header>
        <Favorites defaults={favorites}>
          <main key={pathname}>{children}</main>
        </Favorites>
        <footer className="wrap">
          <span>仙人指路 · 网址导航</span>
          <AdSlot id="footer-text" />
          <a
            href="https://bingoyb.github.io/learn-blog/dist"
            target="_blank"
            rel="noreferrer"
          >
            学习博客
            <ArrowUpRight />
          </a>
          <button type="button" onClick={openSubmit}>
            推荐网站
          </button>
        </footer>
        {up && (
          <button
            className="icon to-top"
            aria-label="回到顶部"
            onClick={() => window.scrollTo({ top: 0 })}
          >
            <ArrowUp />
          </button>
        )}
      </div>
      <Submit />
    </AuthProvider>
  );
}
