"use client";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Folder,
  ListOrdered,
  Pencil,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import type { Site } from "@/data/schema";
import { useLiveSites } from "@/state/catalog";
import { displayName, summary } from "@/utils/display";
import {
  catalogIndex,
  countFavorites,
  groupFavorites,
  hostname,
  isCustom,
  matchesFilter,
  swapFavorites,
  withSummary,
  type Favorite,
  type FavoriteFilter,
} from "@/utils/favorites";
import { clearRecent, useRecent } from "@/utils/recent";
import { createSearch } from "@/utils/search";
import { useAuth } from "./Account";
import FavoriteDialog, {
  recommend,
  useCategoryOptions,
  type CategoryOption,
  type FavoriteTarget,
} from "./FavoriteDialog";
import { SyncNote, useFavorites } from "./Favorites";
import { categoryIcons } from "./categoryIcons";
import { Card } from "./navItem";
import Segmented from "./Segmented";
import { SearchField } from "./form";
import SiteIcon from "./SiteIcon";

type Props = { catalog: Site[]; categories: CategoryOption[] };

// Views of the personal space. A view for bookmarks from the browser
// extension is planned; add it to this list and render it below.
const views: { id: string; title: string }[] = [
  { id: "sites", title: "网站收藏" },
];

export default function PersonalSpace(props: Props) {
  const [view, setView] = useState(views[0].id);
  return (
    <>
      {views.length > 1 && (
        <div className="me-tabs" role="tablist" aria-label="收藏类型">
          {views.map((v) => (
            <button
              key={v.id}
              role="tab"
              id={"tab-" + v.id}
              aria-selected={view === v.id}
              aria-controls={"panel-" + v.id}
              onClick={() => setView(v.id)}
            >
              {v.title}
            </button>
          ))}
        </div>
      )}
      <div
        id={"panel-" + view}
        role={views.length > 1 ? "tabpanel" : undefined}
        aria-labelledby={views.length > 1 ? "tab-" + view : undefined}
      >
        {view === "sites" && <SiteFavorites {...props} />}
      </div>
    </>
  );
}

const filters: { id: FavoriteFilter; title: string }[] = [
  { id: "all", title: "全部" },
  { id: "catalog", title: "站内收录" },
  { id: "custom", title: "自定义" },
];

function GroupIcon({ id }: { id: string | null }) {
  const Icon = (id && categoryIcons[id]) || Folder;
  return <Icon aria-hidden="true" />;
}

/** The last sites opened from here, kept in this browser only. */
function RecentRow() {
  const visits = useRecent((state) => state.visits);
  if (!visits.length) return null;
  return (
    <section className="me-recent" aria-labelledby="recent-heading">
      <h2 id="recent-heading">最近访问</h2>
      <ul>
        {visits.map((visit) => (
          <li key={visit.url}>
            <a
              href={visit.url}
              data-outbound={visit.name}
              target="_blank"
              rel="nofollow noopener noreferrer"
            >
              <SiteIcon {...visit} />
              <span>{visit.name}</span>
            </a>
          </li>
        ))}
      </ul>
      <button className="edit" onClick={clearRecent}>
        清空
      </button>
    </section>
  );
}

function SiteFavorites({ catalog: snapshot, categories: fallback }: Props) {
  const sites = useLiveSites(snapshot);
  const index = useMemo(() => catalogIndex(sites), [sites]);
  const categories = useCategoryOptions(fallback);
  const { items, save, syncing, grouping } = useFavorites();
  const { ready } = useAuth();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FavoriteFilter>("all");
  const [arranging, setArranging] = useState(false);
  const [target, setTarget] = useState<FavoriteTarget>(null);
  const [undo, setUndo] = useState<{ name: string; list: Favorite[] }>();
  // Changes wait until the account (if any) has loaded, so they land in the right place.
  const locked = !ready || syncing;

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(undefined), 8000);
    return () => clearTimeout(timer);
  }, [undo]);

  const search = useMemo(() => createSearch(items), [items]);
  const searching = !!query.trim();
  const groups = useMemo(() => {
    const found = searching ? new Set(search(query).map((s) => s.url)) : null;
    const visible = items.filter(
      (item) =>
        matchesFilter(item, filter, index) && (!found || found.has(item.url)),
    );
    return groupFavorites(visible, grouping ? categories : []);
  }, [items, filter, index, searching, search, query, grouping, categories]);
  const counts = countFavorites(items, index);
  // A lone "未分类" group needs no heading.
  const headings = groups.length > 1 || groups[0]?.id !== null;

  async function remove(item: Favorite, neighbor?: Favorite) {
    const previous = items;
    if (!(await save(items.filter((f) => f.url !== item.url)))) return;
    setUndo({ name: displayName(item.name), list: previous });
    // The row is gone: keep keyboard focus nearby instead of losing it.
    requestAnimationFrame(() => {
      const row = neighbor
        ? document.querySelector(`[data-url="${CSS.escape(neighbor.url)}"]`)
        : null;
      (
        row?.querySelector<HTMLElement>("[data-action=delete]") ??
        document.querySelector<HTMLElement>(".me-actions .edit")
      )?.focus();
    });
  }

  return (
    <>
      <SyncNote />
      <div className="me-toolbar">
        <SearchField
          label="搜索我的收藏"
          value={query}
          onChange={setQuery}
          slash
        />
        <Segmented<FavoriteFilter>
          label="按来源筛选"
          value={filter}
          onChange={setFilter}
          options={filters.map((f) => ({
            value: f.id,
            label: (
              <>
                {f.title}
                <small>{counts[f.id]}</small>
              </>
            ),
          }))}
        />
        <div className="me-actions">
          <button
            className="edit"
            aria-pressed={arranging}
            disabled={!items.length}
            onClick={() => setArranging(!arranging)}
          >
            {arranging ? <Check size={15} /> : <ListOrdered size={15} />}
            {arranging ? "完成" : "整理"}
          </button>
          <button
            className="primary"
            disabled={locked}
            onClick={() => setTarget({})}
          >
            <Plus size={16} />
            添加网站
          </button>
        </div>
      </div>
      {!items.length && !syncing && (
        <div className="me-blank">
          <Star size={30} aria-hidden="true" />
          <strong>还没有收藏</strong>
          <p>添加任意网址，或者在分类页点亮网站右上角的星标。</p>
          <Link className="outline" href="/nav/tools" prefetch={false}>
            去逛逛工具
          </Link>
        </div>
      )}
      {!!items.length && !groups.length && (
        <p className="me-empty" role="status">
          没有匹配的收藏
        </p>
      )}
      {!searching && !arranging && <RecentRow />}
      {groups.map((group) => (
        <section
          className="me-group"
          key={group.id ?? "none"}
          data-cat={group.id ?? undefined}
          aria-label={headings ? undefined : "收藏列表"}
        >
          {headings && (
            <h2>
              <GroupIcon id={group.id} />
              {group.title}
              <small>{group.items.length}</small>
            </h2>
          )}
          {arranging ? (
            <ul className="me-rows">
              {group.items.map((item, i) => {
                const custom = isCustom(item, index);
                const name = displayName(item.name);
                const prev = group.items[i - 1];
                const next = group.items[i + 1];
                return (
                  <li className="me-row" key={item.url} data-url={item.url}>
                    <SiteIcon {...item} personal={custom} />
                    <div className="me-row-body">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="nofollow noopener noreferrer"
                        data-outbound={name}
                      >
                        {name}
                      </a>
                      <span>
                        {summary(item.name, item.desc) || hostname(item.url)}
                      </span>
                    </div>
                    <span className="me-host">{hostname(item.url)}</span>
                    <div className="me-row-actions">
                      {!searching && (
                        <>
                          <button
                            className="icon"
                            aria-label={"上移" + name}
                            title="上移"
                            disabled={locked || !prev}
                            onClick={() =>
                              save(swapFavorites(items, item.url, prev.url))
                            }
                          >
                            <ArrowUp />
                          </button>
                          <button
                            className="icon"
                            aria-label={"下移" + name}
                            title="下移"
                            disabled={locked || !next}
                            onClick={() =>
                              save(swapFavorites(items, item.url, next.url))
                            }
                          >
                            <ArrowDown />
                          </button>
                        </>
                      )}
                      <button
                        className="icon"
                        aria-label={"编辑" + name}
                        title="编辑"
                        disabled={locked}
                        onClick={() => setTarget({ item })}
                      >
                        <Pencil />
                      </button>
                      {custom && (
                        <button
                          className="icon"
                          aria-label={"推荐收录" + name}
                          title="推荐收录"
                          onClick={() => recommend(item, categories)}
                        >
                          <Send />
                        </button>
                      )}
                      <button
                        className="icon"
                        aria-label={"删除" + name}
                        title="删除"
                        data-action="delete"
                        disabled={locked}
                        onClick={() => remove(item, next ?? prev)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="grid">
              {group.items.map((item) => (
                <Card
                  key={item.url}
                  site={withSummary(item)}
                  home
                  personal={isCustom(item, index)}
                />
              ))}
            </div>
          )}
        </section>
      ))}
      <FavoriteDialog
        target={target}
        close={() => setTarget(null)}
        index={index}
        categories={categories}
      />
      {undo && (
        <div className="toast me-undo" role="status">
          已删除「{undo.name}」
          <button
            onClick={() => {
              save(undo.list, { restore: true });
              setUndo(undefined);
            }}
          >
            撤销
          </button>
        </div>
      )}
    </>
  );
}
