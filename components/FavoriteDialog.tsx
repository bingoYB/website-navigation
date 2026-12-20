"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Send, Trash2, X } from "lucide-react";
import { useCatalogStore } from "@/state/catalog";
import { displayName } from "@/utils/display";
import {
  categoryOf,
  favoriteLimits,
  hostname,
  isCustom,
  normalizeUrl,
  parseFavoriteInput,
  topCategories,
  upsertFavorite,
  type CatalogIndex,
  type Favorite,
} from "@/utils/favorites";
import { urlKey } from "@/utils/submission";
import { useFavorites } from "./Favorites";
import { openSubmit } from "./Submit";

export type CategoryOption = { id: string; title: string };

/** Top-level categories from the live catalog, falling back to the build-time list. */
export function useCategoryOptions(fallback: CategoryOption[]): CategoryOption[] {
  const tree = useCatalogStore((s) => s.tree);
  return useMemo(
    () =>
      tree
        ? topCategories(tree).map(({ id, title }) => ({ id, title }))
        : fallback,
    [tree, fallback],
  );
}

/** Opens the public "推荐网站" form prefilled with a custom favorite. */
export function recommend(item: Favorite, categories: CategoryOption[]) {
  openSubmit({
    url: item.url,
    name: item.name,
    desc: item.desc,
    category: categories.find((c) => c.id === item.category)?.title,
  });
}

/** `target`: null when closed, `{}` to add, `{ item }` to edit. */
export type FavoriteTarget = { item?: Favorite } | null;

export default function FavoriteDialog({
  target,
  close,
  index,
  categories,
}: {
  target: FavoriteTarget;
  close: () => void;
  index: CatalogIndex;
  categories: CategoryOption[];
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (target && !dialog.open) {
      dialog.showModal();
      // showModal() focuses the close button; start in the URL field when adding.
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!target && dialog.open) dialog.close();
  }, [target]);
  return (
    <dialog
      ref={ref}
      aria-labelledby="favorite-title"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      {target && (
        <FavoriteForm
          item={target.item}
          index={index}
          categories={categories}
          close={() => ref.current?.close()}
        />
      )}
    </dialog>
  );
}

function FavoriteForm({
  item,
  index,
  categories,
  close,
}: {
  item?: Favorite;
  index: CatalogIndex;
  categories: CategoryOption[];
  close: () => void;
}) {
  const { items, save, cloud, limit, grouping } = useFavorites();
  const tree = useCatalogStore((s) => s.tree);
  const [url, setUrl] = useState(item?.url ?? "");
  const [name, setName] = useState(item?.name ?? "");
  const [desc, setDesc] = useState(item?.desc ?? "");
  // undefined: not chosen yet, so catalog URLs preselect their own category.
  const [category, setCategory] = useState<string | undefined>(
    item ? (item.category ?? "") : undefined,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const normalized = normalizeUrl(url);
  const key = normalized ? urlKey(normalized) : "";
  const listed = key ? index.get(key) : undefined;
  const duplicate = key
    ? items.find((f) => f.url !== item?.url && urlKey(f.url) === key)
    : undefined;
  const chosen =
    category ?? (listed ? categoryOf(listed.url, tree ?? []) : undefined) ?? "";
  const full = !item && cloud && items.length >= limit;
  const title = item ? "编辑收藏" : "添加网站";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const parsed = parseFavoriteInput({
      url,
      name: listed?.name ?? name,
      desc: listed?.desc ?? desc,
      category: chosen,
    });
    if (parsed.ok === false) return setError(parsed.error);
    if (full) return setError(`收藏已满：最多 ${limit} 个网站，请先移除一些`);
    const result = upsertFavorite(items, parsed.value, index, item?.url);
    if (result.ok === false) return setError(result.error);
    setBusy(true);
    const saved = await save(result.list);
    setBusy(false);
    if (saved) close();
  }

  async function remove() {
    if (!item) return;
    if (!deleting) return setDeleting(true);
    setBusy(true);
    const saved = await save(items.filter((f) => f.url !== item.url));
    setBusy(false);
    if (saved) close();
  }

  return (
    <div className="dialog-body">
      <div className="section-head">
        <h2 id="favorite-title">{title}</h2>
        <button className="icon" type="button" aria-label="关闭" onClick={close}>
          <X />
        </button>
      </div>
      <form className="form" onSubmit={submit} noValidate>
        <p className="form-note">
          收藏仅自己可见，站内未收录的网址会标记为「自定义」。
          {cloud && !item ? ` 已用 ${items.length} / ${limit}。` : ""}
        </p>
        <label>
          网址
          <input
            name="url"
            type="text"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            required
            data-autofocus={item ? undefined : ""}
            maxLength={favoriteLimits.url}
            placeholder="https://"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError("");
            }}
          />
        </label>
        {listed && !duplicate && (
          <p className="form-note fav-listed" role="status">
            站内已收录「{displayName(listed.name)}」，将使用站内的名称和简介。
          </p>
        )}
        {duplicate && (
          <p className="form-note fav-listed" role="status">
            「{displayName(duplicate.name)}」已在收藏中。
          </p>
        )}
        <label>
          名称
          <input
            name="name"
            maxLength={favoriteLimits.name}
            placeholder={normalized ? hostname(normalized) : "默认使用网址域名"}
            disabled={!!listed}
            value={listed?.name ?? name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          简介（可选）
          <textarea
            name="desc"
            rows={2}
            maxLength={favoriteLimits.desc}
            disabled={!!listed}
            value={listed?.desc ?? desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </label>
        {grouping && (
          <label>
            分组（可选）
            <select
              name="category"
              value={chosen}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">未分类</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {(error || full) && (
          <p className="form-error" role="alert">
            {error || `收藏已满：最多 ${limit} 个网站，请先移除一些`}
          </p>
        )}
        <div className="editor-foot fav-foot">
          {item && (
            <div className="fav-foot-start">
              <button
                type="button"
                className="fav-danger"
                disabled={busy}
                onClick={remove}
              >
                <Trash2 size={15} />
                {deleting ? "确认删除" : "删除"}
              </button>
              {isCustom(item, index) && (
                <button
                  type="button"
                  title="推荐给站长收录到公开目录"
                  onClick={() => {
                    close();
                    recommend(item, categories);
                  }}
                >
                  <Send size={15} />
                  推荐收录
                </button>
              )}
            </div>
          )}
          <button type="button" onClick={close}>
            取消
          </button>
          <button className="primary" type="submit" disabled={busy || full}>
            <Check size={16} />
            {item ? "保存" : "添加"}
          </button>
        </div>
      </form>
    </div>
  );
}
