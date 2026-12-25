"use client";
import { Command } from "cmdk";
import {
  AppWindow,
  Clock3,
  FileText,
  Folder,
  Globe,
  History,
  House,
  Info,
  Layers,
  Search,
  Send,
  Signpost,
  Sparkles,
  Star,
  Trash2,
  UserRound,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { Site } from "@/data/schema";
import { useLiveSites } from "@/state/catalog";
import { useKeywords } from "@/state/keywords";
import { displayName, summary } from "@/utils/display";
import { engineAction, engineKey, searchEngines } from "@/utils/engines";
import { track } from "@/utils/events";
import { catalogIndex, isCustom } from "@/utils/favorites";
import { clearRecent, recordVisit, useRecent } from "@/utils/recent";
import { createSearch } from "@/utils/search";
import { setSky, skies, skyNames, type SkyMode } from "@/utils/sky";
import { useAuth } from "./Account";
import { useFavorites } from "./Favorites";
import { categoryIcons } from "./categoryIcons";
import SiteIcon from "./SiteIcon";
import { skyIcons } from "./skyIcons";
import { openSubmit } from "./SubmitHost";

const noSites: Site[] = [];

/** The build-time catalog, for when the live one is unreachable. */
function useSnapshot(needed: boolean) {
  const [sites, setSites] = useState(noSites);
  useEffect(() => {
    if (!needed) return;
    let stale = false;
    import("@/data").then((data) => !stale && setSites(data.sites));
    return () => {
      stale = true;
    };
  }, [needed]);
  return sites;
}

function currentEngine() {
  try {
    const { engine } = JSON.parse(localStorage.getItem(engineKey) ?? "{}");
    return (
      searchEngines.find(({ name }) => name === engine) ?? searchEngines[0]
    );
  } catch {
    return searchEngines[0];
  }
}

export default function Palette({
  open,
  close,
  menu,
}: {
  open: boolean;
  close: () => void;
  menu: { id: string; title: string }[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { user, openAccount } = useAuth();
  const { items } = useFavorites();
  const visits = useRecent((state) => state.visits);
  const [query, setQuery] = useState("");
  const live = useLiveSites(noSites);
  const snapshot = useSnapshot(!live.length);
  const sites = live.length ? live : snapshot;
  const custom = useMemo(() => {
    const index = catalogIndex(sites);
    return items.filter((item) => isCustom(item, index));
  }, [sites, items]);
  const keywordsOf = useKeywords(open);
  const search = useMemo(
    () => createSearch([...custom, ...sites], keywordsOf),
    [custom, sites, keywordsOf],
  );
  const text = useDeferredValue(query).trim();
  const found = useMemo(() => search(text).slice(0, 12), [search, text]);

  // cmdk picks its first item before the deferred results are in, and loses it
  // when they replace the list. Enter has to open the first result.
  const [value, setValue] = useState("");
  useEffect(() => {
    const first = dialog.current?.querySelector("[cmdk-item]");
    setValue(first?.getAttribute("data-value") ?? "");
  }, [open, text, found]);

  useEffect(() => {
    const element = dialog.current;
    if (open && !element?.open) {
      element?.showModal();
      // The dialog would focus cmdk's root (tabindex -1), not the input.
      input.current?.focus();
    }
    if (!open && element?.open) element.close();
  }, [open]);

  // Leave the dialog first: the target may open another one or move focus.
  const run = (action: () => void) => () => {
    close();
    setQuery("");
    action();
  };
  const visit = (site: { url: string; name: string }) =>
    run(() => {
      const name = displayName(site.name);
      track("outbound_click");
      recordVisit({ url: site.url, name });
      window.open(site.url, "_blank", "noopener,noreferrer");
    });
  const engine = currentEngine();
  const matches = (label: string) =>
    !text || label.toLowerCase().includes(text.toLowerCase());

  const pages = [
    ...menu.map(({ id, title }) => ({
      title: id === "home" ? title : title + "导航",
      href: id === "home" ? "/" : "/nav/" + id,
      Icon: id === "home" ? House : (categoryIcons[id] ?? Folder),
      cat: id,
    })),
    { title: "问路签 · 抽签", href: "/ask", Icon: Signpost, cat: undefined },
    { title: "专题", href: "/topics", Icon: Layers, cat: undefined },
    { title: "文章", href: "/articles", Icon: FileText, cat: undefined },
    { title: "在 AI 里用 · MCP", href: "/ai", Icon: Sparkles, cat: undefined },
    { title: "我的收藏", href: "/me", Icon: Star, cat: undefined },
    { title: "设为起始页", href: "/start", Icon: AppWindow, cat: undefined },
    { title: "关于本站", href: "/about", Icon: Info, cat: undefined },
  ].filter(({ title }) => matches(title));
  const actions = [
    { title: "推荐网站", Icon: Send, action: () => openSubmit() },
    {
      title: user ? "我的账号" : "登录",
      Icon: UserRound,
      action: () => openAccount(),
    },
  ].filter(({ title }) => matches(title));
  const modes = (["auto", ...skies] as SkyMode[])
    .map((mode) => ({
      mode,
      title: "天色 · " + skyNames[mode],
      Icon: mode === "auto" ? Clock3 : skyIcons[mode],
    }))
    .filter(({ title }) => matches(title));

  return (
    <dialog
      ref={dialog}
      className="palette"
      aria-label="快速查找"
      onClose={() => {
        close();
        setQuery("");
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <Command
        label="快速查找"
        shouldFilter={false}
        loop
        value={value}
        onValueChange={setValue}
      >
        <div className="palette-input">
          <Search size={20} aria-hidden="true" />
          <Command.Input
            ref={input}
            value={query}
            onValueChange={setQuery}
            placeholder="查找网站、分类或操作…"
          />
          <kbd>esc</kbd>
        </div>
        <Command.List>
          {!text && visits.length > 0 && (
            <Command.Group heading="最近访问">
              {visits.slice(0, 5).map((item) => (
                <Command.Item
                  key={item.url}
                  value={"visit " + item.url}
                  onSelect={visit(item)}
                >
                  <SiteIcon {...item} />
                  <strong>{item.name}</strong>
                  <span>{new URL(item.url).hostname}</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {text && found.length > 0 && (
            <Command.Group heading="网站">
              {found.map((site) => (
                <Command.Item
                  key={site.url}
                  value={"site " + site.url}
                  onSelect={visit(site)}
                >
                  <SiteIcon {...site} personal={custom.includes(site)} />
                  <strong>{displayName(site.name)}</strong>
                  <span>{summary(site.name, site.desc)}</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {text && (
            <Command.Group heading={engine.ai ? "AI 助手" : "网页搜索"}>
              <Command.Item
                value="engine"
                onSelect={run(() => {
                  track("search", engine.ai ? "ai" : "engine");
                  if (!found.length) track("search_no_result");
                  window.open(
                    engine.searchUrl + encodeURIComponent(text),
                    "_blank",
                    "noopener,noreferrer",
                  );
                })}
              >
                <Image
                  src={engine.icon}
                  width={20}
                  height={20}
                  alt=""
                  unoptimized
                />
                <strong>
                  {engine.ai ? engineAction(engine) : `用${engine.name}搜索`}「
                  {text}」
                </strong>
                <Globe size={15} />
              </Command.Item>
            </Command.Group>
          )}
          {pages.length > 0 && (
            <Command.Group heading="前往">
              {pages.map(({ title, href, Icon, cat }) => (
                <Command.Item
                  key={href}
                  value={"page " + href}
                  data-cat={cat}
                  onSelect={run(() => router.push(href))}
                >
                  <Icon size={18} />
                  <strong>{title}</strong>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {(actions.length > 0 || modes.length > 0) && (
            <Command.Group heading="操作">
              {actions.map(({ title, Icon, action }) => (
                <Command.Item
                  key={title}
                  value={"action " + title}
                  onSelect={run(action)}
                >
                  <Icon size={18} />
                  <strong>{title}</strong>
                </Command.Item>
              ))}
              {modes.map(({ mode, title, Icon }) => (
                <Command.Item
                  key={mode}
                  value={"sky " + mode}
                  onSelect={run(() => setSky(mode))}
                >
                  <Icon size={18} />
                  <strong>{title}</strong>
                </Command.Item>
              ))}
              {!text && visits.length > 0 && (
                <Command.Item value="clear" onSelect={clearRecent}>
                  <Trash2 size={18} />
                  <strong>清除最近访问</strong>
                </Command.Item>
              )}
            </Command.Group>
          )}
        </Command.List>
        <p className="palette-hint" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> 选择
          </span>
          <span>
            <kbd>↵</kbd> 打开
          </span>
          <span>
            <History size={13} /> 访问记录只保存在本浏览器
          </span>
        </p>
      </Command>
    </dialog>
  );
}
