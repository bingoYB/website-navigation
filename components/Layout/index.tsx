"use client";
import { Favorites } from "../Favorites";
import { AuthProvider, useAuth } from "../Account";
import SubmitHost, { openSubmit } from "../SubmitHost";
import AdSlot from "../AdSlot";
import { useLiveMenu, useLoadCatalog } from "@/state/catalog";
import type { Site } from "@/data/schema";
import * as m from "motion/react-m";
import Link, { useLinkStatus } from "next/link";
import {
  useParams,
  usePathname,
  useSelectedLayoutSegment,
} from "next/navigation";
import {
  useEffect,
  useMemo,
  useState,
  useRef,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Menu as MenuIcon,
  X,
  ChevronDown,
  Star,
  Settings,
  House,
  Search,
  ArrowUp,
  ArrowUpRight,
  Folder,
  Send,
  UserRound,
  Layers,
  FileText,
  Signpost,
  type LucideIcon,
} from "lucide-react";
import { setPreference, usePreference } from "@/state/preferences";
import { assetPath } from "@/utils/assetPath";
import { railCurrent } from "@/utils/railCurrent";
import { loadRecent, recordVisit } from "@/utils/recent";
import { applySky, currentMode } from "@/utils/sky";
import Brand from "../Brand";
import Clarity from "../Clarity";
import { categoryIcons } from "../categoryIcons";
import Footer from "../Footer";
import { Switch } from "../form";
import MotionRoot from "../MotionRoot";
import PaletteHost, { openPalette } from "../PaletteHost";
import { GithubMark } from "../SiteIcon";
import SkyPicker from "../SkyPicker";
import IntentLink from "../IntentLink";
import RailTip from "./RailTip";
import useWarmPages from "./useWarmPages";

export type Menu = typeof import("@/data").menu;
// Content sections live outside the catalog menu.
const sections = [
  { id: "ask", title: "问路签", Icon: Signpost },
  { id: "topics", title: "专题", Icon: Layers },
  { id: "articles", title: "文章", Icon: FileText },
];

/** Highlight that slides between the rows of the rail. */
const Here = () => (
  <m.i className="here" layoutId="rail-here" aria-hidden="true" />
);

type Going = Dispatch<SetStateAction<string | undefined>>;

/** Reports the entry of the surrounding link while its page is on the way. */
function Underway({ id, setGoing }: { id: string; setGoing: Going }) {
  const { pending } = useLinkStatus();
  useEffect(() => {
    if (!pending) return;
    setGoing(id);
    // Another entry may have been clicked in the meantime.
    return () => setGoing((now) => (now === id ? undefined : now));
  }, [pending, id, setGoing]);
  return null;
}

function RailLink({
  id,
  href,
  title,
  Icon,
  active,
  lit,
  setGoing,
  children,
  ...rest
}: {
  id: string;
  href: string;
  title: string;
  Icon: LucideIcon;
  /** The page shown belongs to this entry. */
  active: boolean;
  /** Carries the highlight, which moves on the click, before the page does. */
  lit: boolean;
  setGoing: Going;
  children?: React.ReactNode;
  "data-cat"?: string;
}) {
  return (
    <div className="rail-row" {...rest}>
      <IntentLink
        href={href}
        data-tip={title}
        data-lit={lit || undefined}
        aria-current={active ? "page" : undefined}
        aria-label={title}
      >
        <Underway id={id} setGoing={setGoing} />
        {lit && <Here />}
        <Icon size={18} />
        <span>{title}</span>
      </IntentLink>
      {children}
    </div>
  );
}

/** Sites opened from any page, for 最近访问 (this browser only). */
function useVisitLog() {
  useEffect(() => {
    loadRecent();
    const log = (event: MouseEvent) => {
      // Middle clicks open a tab too; right clicks do not.
      if (event.button > 1 || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[data-outbound]");
      const name = link?.dataset.outbound;
      if (link?.href && name) recordVisit({ url: link.href, name });
    };
    document.addEventListener("click", log);
    document.addEventListener("auxclick", log);
    return () => {
      document.removeEventListener("click", log);
      document.removeEventListener("auxclick", log);
    };
  }, []);
}

/** Keeps an automatic sky in step with the clock on every page. */
function useSkyClock() {
  useEffect(() => {
    const follow = () => applySky(currentMode());
    follow();
    const timer = window.setInterval(follow, 60000);
    document.addEventListener("visibilitychange", follow);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", follow);
    };
  }, []);
}

function AccountRow() {
  const { user, ready, openAccount } = useAuth();
  const label = user ? "我的账号" : "登录";
  return (
    <div className="rail-row">
      <button
        className="rail-action"
        data-tip={label}
        aria-label={label}
        title={user?.email}
        onClick={() => openAccount()}
        aria-busy={!ready}
      >
        <UserRound size={18} />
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
  useSkyClock();
  useVisitLog();
  const menu = useLiveMenu(snapshotMenu);
  const { tab } = useParams();
  const pathname = usePathname();
  // The one 404 page answers for any address: highlighting an entry by address
  // would not match its prerendered markup.
  const lost = useSelectedLayoutSegment() === "/_not-found";
  const current = lost ? undefined : railCurrent(pathname);
  const [going, setGoing] = useState<string>();
  const entry = (id: string) => ({
    id,
    active: current === id,
    lit: (going ?? current) === id,
    setGoing,
  });
  const [up, setUp] = useState(false);
  useEffect(() => {
    const scroll = () => setUp(window.scrollY > 520);
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  const [drawer, setDrawer] = useState(false);
  const [expanded, setExpanded] = useState<string>();
  // The last three hold the whole catalog and weigh as much as all the others.
  const pages = useMemo(
    () => [
      ...snapshotMenu
        .filter(({ id }) => id !== "home")
        .map(({ id }) => "/nav/" + id),
      "/topics",
      "/articles",
      "/",
      "/ask",
      "/me",
    ],
    [snapshotMenu],
  );
  useWarmPages(pages, { drawer, paused: !!going });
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
    <MotionRoot>
      <AuthProvider>
        <Favorites defaults={favorites}>
          <m.aside
            layoutRoot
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
                setPreference(
                  "compact",
                  document.documentElement.dataset.compact === "yes"
                    ? "no"
                    : "yes",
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
            <button
              className="rail-search"
              data-tip="快速查找"
              onClick={openPalette}
            >
              <Search size={17} />
              <span>快速查找</span>
              <kbd aria-hidden="true">⌘K</kbd>
            </button>
            <m.nav layoutScroll aria-label="主导航" className="rail-nav">
              {menu.map(({ id, title, sub }) => {
                const Icon =
                  id === "home" ? House : (categoryIcons[id] ?? Folder);
                const href = id === "home" ? "/" : "/nav/" + id;
                const open = expanded === id;
                return (
                  <div key={id}>
                    <RailLink
                      {...entry(id)}
                      href={href}
                      title={title}
                      Icon={Icon}
                      data-cat={id}
                    >
                      {!!sub.length && (
                        <button
                          aria-label={title + "子分类"}
                          aria-expanded={open}
                          aria-controls={"group-" + id}
                          onClick={() => setExpanded(open ? undefined : id)}
                        >
                          <ChevronDown size={15} />
                        </button>
                      )}
                    </RailLink>
                    {!!sub.length && (
                      <div
                        className="rail-group"
                        id={"group-" + id}
                        inert={!open}
                      >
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
                              <Underway id={id} setGoing={setGoing} />
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              <hr />
              {sections.map(({ id, title, Icon }) => (
                <RailLink
                  key={id}
                  {...entry(id)}
                  href={"/" + id}
                  title={title}
                  Icon={Icon}
                />
              ))}
              <RailLink
                {...entry("me")}
                href="/me"
                title="我的收藏"
                Icon={Star}
              />
              <hr />
              <div className="rail-row">
                <button
                  className="rail-action"
                  data-tip="推荐网站"
                  aria-label="推荐网站"
                  onClick={openSubmit}
                >
                  <Send size={18} />
                  <span>推荐网站</span>
                </button>
              </div>
              <AccountRow />
            </m.nav>
            <AdSlot id="sidebar-foot" />
            <div className="actions">
              <SkyPicker />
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
                <Switch
                  label="减少动态效果"
                  hint="停用飘落物、云雾和滑动动画"
                  ref={motion}
                  onChange={(e) =>
                    setPreference(
                      "motion",
                      e.target.checked ? "reduce" : "auto",
                    )
                  }
                />
              </div>
            </dialog>
          </m.aside>
          <div
            className="scrim"
            aria-hidden="true"
            onClick={() => setDrawer(false)}
          />
          {going && <div className="underway" aria-hidden="true" />}
          <div className="workspace" inert={drawer}>
            <header className="mobile-only">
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
              <button
                className="icon"
                aria-label="快速查找"
                onClick={openPalette}
              >
                <Search />
              </button>
            </header>
            <main
              key={pathname}
              className={pathname === "/" ? undefined : "inner"}
              aria-busy={!!going || undefined}
            >
              {children}
            </main>
            <Footer menu={menu} />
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
          <SubmitHost />
          <RailTip />
          <Clarity />
          <PaletteHost menu={menu} />
        </Favorites>
      </AuthProvider>
    </MotionRoot>
  );
}
