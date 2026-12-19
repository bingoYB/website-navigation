"use client";
import {
  Star,
  SlidersHorizontal,
  Compass,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  X,
  Plus,
  Check,
  Search,
} from "lucide-react";
import { useRef, useState, useMemo } from "react";
import Link from "next/link";
import { Card } from "./navItem";
import { SyncNote, useFavorites } from "./Favorites";
import FavoriteDialog, {
  useCategoryOptions,
  type CategoryOption,
  type FavoriteTarget,
} from "./FavoriteDialog";
import { displayName } from "@/utils/display";
import SiteIcon from "./SiteIcon";
import type { Site } from "@/data/schema";
import { createSearch } from "@/utils/search";
import {
  catalogIndex,
  isCustom,
  withSummary,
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
                    title={!saved && full ? `最多收藏 ${limit} 个网站` : undefined}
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

export default function Dashboard({
  catalog: snapshot,
  categories: fallback = [],
  guides,
}: {
  catalog: Site[];
  /** Top-level catalog categories offered as favorite groups. */
  categories?: CategoryOption[];
  guides: { slug: string; site: Site; topic: string }[];
}) {
  const catalog = useLiveSites(snapshot);
  const index = useMemo(() => catalogIndex(catalog), [catalog]);
  const categories = useCategoryOptions(fallback);
  const { items, syncing } = useFavorites();
  const [adding, setAdding] = useState<FavoriteTarget>(null);
  const [topic, setTopic] = useState("精选");
  const list =
    topic === "精选"
      ? ["doc2x", "photopea", "tinyjpg", "carbon"]
          .map((id) => guides.find((g) => g.slug === id))
          .filter(Boolean)
      : guides.filter((g) => g.topic === topic);
  return (
    <div className="wrap dashboard">
      <section id="favorites">
        <div className="section-head">
          <h2>
            <Star />
            常用网站
          </h2>
          <div className="fav-actions">
            <button className="edit" onClick={() => setAdding({})}>
              <Plus size={15} />
              添加网站
            </button>
            <Editor catalog={catalog} index={index} />
          </div>
        </div>
        <div className="grid">
          {items.slice(0, shortcuts).map((site) => (
            <Card
              site={withSummary(site)}
              home
              personal={isCustom(site, index)}
              key={site.url}
            />
          ))}
        </div>
        {!items.length && !syncing && (
          <p>点击「添加网站」收藏任意网址，或在分类页点亮星标。</p>
        )}
        {items.length > shortcuts && (
          <Link className="more fav-all" href="/me">
            查看全部 {items.length} 个
            <ChevronRight size={16} />
          </Link>
        )}
        <SyncNote />
        <FavoriteDialog
          target={adding}
          close={() => setAdding(null)}
          index={index}
          categories={categories}
        />
      </section>
      <section>
        <div className="section-head">
          <h2>
            <Compass />
            工具发现
          </h2>
          <div className="filters">
            {["精选", ...new Set(guides.map((g) => g.topic))].map((t) => (
              <button
                aria-pressed={t === topic}
                key={t}
                onClick={() => setTopic(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <Link className="more" href="/nav/tools">
            全部工具
            <ChevronRight size={16} />
          </Link>
        </div>
        <div className="grid" key={topic}>
          {list.map((g) => (
            <Card key={g.slug} site={g.site} slug={g.slug} />
          ))}
        </div>
      </section>
    </div>
  );
}
