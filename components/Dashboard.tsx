"use client";
import {
  SlidersHorizontal,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  X,
  Plus,
  Check,
  Search,
} from "lucide-react";
import {
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import * as m from "motion/react-m";
import { useRef, useState, useMemo } from "react";
import Link from "next/link";
import { SyncNote, useFavorites } from "./Favorites";
import FavoriteDialog, {
  useCategoryOptions,
  type CategoryOption,
  type FavoriteTarget,
} from "./FavoriteDialog";
import { displayName, summary } from "@/utils/display";
import { track } from "@/utils/events";
import SiteIcon from "./SiteIcon";
import type { Site } from "@/data/schema";
import { createSearch } from "@/utils/search";
import {
  catalogIndex,
  isCustom,
  type CatalogIndex,
  type Favorite,
} from "@/utils/favorites";
import { useLiveSites } from "@/state/catalog";

// The home page shows the first favorites as shortcuts; /me lists them all.
const shortcuts = 16;

function Editor({ catalog, index }: { catalog: Site[]; index: CatalogIndex }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { items, save, cloud, limit } = useFavorites();
  const [draft, setDraft] = useState<Favorite[]>([]);
  const full = cloud && draft.length >= limit;
  const [query, setQuery] = useState("");
  const search = useMemo(() => createSearch(catalog), [catalog]);
  const results = query.trim() ? search(query) : draft;
  function move(index: number, step: number) {
    const next = draft.slice();
    next.splice(index + step, 0, ...next.splice(index, 1));
    setDraft(next);
  }
  return (
    <>
      <button
        className="edit"
        onClick={() => {
          setDraft(items);
          setQuery("");
          ref.current.showModal();
        }}
      >
        <SlidersHorizontal size={15} />
        管理常用
      </button>
      <dialog
        ref={ref}
        aria-labelledby="editor-title"
        onClose={() => {
          setDraft([]);
          setQuery("");
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) ref.current.close();
        }}
      >
        <div className="dialog-body">
          <div className="section-head">
            <h2 id="editor-title">管理常用网站</h2>
            <button
              className="icon"
              aria-label="关闭"
              onClick={() => ref.current.close()}
            >
              <X />
            </button>
          </div>
          <label className="filter">
            <Search size={18} />
            <input
              value={query}
              placeholder="搜索站内网站并添加"
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button aria-label="清空筛选" onClick={() => setQuery("")}>
                <X size={16} />
              </button>
            )}
          </label>
          <div className="rows">
            {results.map((s, i) => {
              const saved = draft.some((d) => d.url === s.url);
              return (
                <div key={s.url} className="row">
                  <SiteIcon {...s} personal={isCustom(s, index)} />
                  <strong>{displayName(s.name)}</strong>
                  {!query.trim() && (
                    <>
                      <button
                        className="icon"
                        aria-label={"上移" + s.name}
                        disabled={!i}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        className="icon"
                        aria-label={"下移" + s.name}
                        disabled={i === draft.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown />
                      </button>
                    </>
                  )}
                  <button
                    className="icon"
                    aria-label={(saved ? "移除" : "添加") + s.name}
                    disabled={!saved && full}
                    title={
                      !saved && full ? `最多收藏 ${limit} 个网站` : undefined
                    }
                    onClick={() =>
                      setDraft(
                        saved
                          ? draft.filter((d) => d.url !== s.url)
                          : [...draft, s],
                      )
                    }
                  >
                    {saved ? <X /> : <Plus />}
                  </button>
                </div>
              );
            })}
            {!results.length && (
              <p>
                {query.trim()
                  ? "没有找到相关网站"
                  : "在上方搜索，添加第一个常用网站"}
              </p>
            )}
          </div>
          <div className="editor-foot">
            <span role="status">
              已选 {draft.length}
              {cloud ? ` / ${limit}` : ""} 个
            </span>
            <button onClick={() => ref.current.close()}>取消</button>
            <button
              className="primary"
              onClick={async () => {
                if (await save(draft)) ref.current.close();
              }}
            >
              <Check size={16} />
              保存
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

/** Reach of the dock's magnification around the pointer, in pixels. */
const reach = 150;

type Pointer = { x: MotionValue<number>; y: MotionValue<number> };

/** Icons swell with their distance to the pointer, like a dock. */
function DockIcon({
  pointer,
  children,
}: {
  pointer: Pointer;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const near = useTransform(() => {
    const x = pointer.x.get();
    const y = pointer.y.get();
    const box = ref.current?.getBoundingClientRect();
    if (!box || !Number.isFinite(x)) return 0;
    const distance = Math.hypot(
      x - box.left - box.width / 2,
      y - box.top - box.height / 2,
    );
    // Cosine falloff: flat at the icon, smooth at the edge.
    return distance < reach
      ? (1 + Math.cos((Math.PI * distance) / reach)) / 2
      : 0;
  });
  const spring = useSpring(near, { stiffness: 380, damping: 24, mass: 0.5 });
  const scale = useTransform(spring, [0, 1], [1, 1.32]);
  const y = useTransform(spring, [0, 1], [0, -9]);
  return (
    // The outer box stays put so measuring it is not affected by the scale.
    <span ref={ref} className="dock-icon">
      <m.span style={{ scale, y }}>{children}</m.span>
    </span>
  );
}

export default function Dashboard({
  catalog: snapshot,
  categories: fallback = [],
}: {
  catalog: Site[];
  /** Top-level catalog categories offered as favorite groups. */
  categories?: CategoryOption[];
}) {
  const catalog = useLiveSites(snapshot);
  const index = useMemo(() => catalogIndex(catalog), [catalog]);
  const categories = useCategoryOptions(fallback);
  const { items } = useFavorites();
  const [adding, setAdding] = useState<FavoriteTarget>(null);
  const x = useMotionValue(Infinity);
  const y = useMotionValue(Infinity);
  const pointer = useMemo(() => ({ x, y }), [x, y]);
  const rest = () => {
    x.set(Infinity);
    y.set(Infinity);
  };
  return (
    <section
      id="favorites"
      className="dock"
      aria-labelledby="favorites-heading"
    >
      <h2 id="favorites-heading" className="sr-only">
        常用网站
      </h2>
      <div
        className="dock-tray"
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          x.set(event.clientX);
          y.set(event.clientY);
        }}
        onPointerLeave={rest}
      >
        {items.slice(0, shortcuts).map((site) => (
          <a
            key={site.url}
            className="dock-item"
            href={site.url}
            data-outbound={displayName(site.name)}
            target="_blank"
            rel="nofollow noopener noreferrer"
            title={
              displayName(site.name) + " · " + summary(site.name, site.desc)
            }
          >
            <DockIcon pointer={pointer}>
              <SiteIcon {...site} personal={isCustom(site, index)} />
            </DockIcon>
            <span className="dock-label">{displayName(site.name)}</span>
          </a>
        ))}
        <button className="dock-item" onClick={() => setAdding({})}>
          <DockIcon pointer={pointer}>
            <span className="mark dock-add">
              <Plus />
            </span>
          </DockIcon>
          <span className="dock-label">添加网站</span>
        </button>
      </div>
      <div className="dock-foot">
        <SyncNote />
        <div className="fav-actions">
          <Link
            className="edit start-link"
            href="/start"
            prefetch={false}
            onClick={() => track("action", "start_open")}
          >
            设为起始页
          </Link>
          {items.length > shortcuts && (
            <Link className="edit" href="/me" prefetch={false}>
              全部 {items.length} 个
              <ChevronRight size={15} />
            </Link>
          )}
          <Editor catalog={catalog} index={index} />
        </div>
      </div>
      <FavoriteDialog
        target={adding}
        close={() => setAdding(null)}
        index={index}
        categories={categories}
      />
    </section>
  );
}
