"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocalStorageState } from "@/utils/hooks/useLocalStorage";
import type { Site } from "@/data/schema";
import {
  categoryOf,
  deriveCategories,
  dropRetired,
  isDefaultList,
  parseFavorites,
  type Favorite,
} from "@/utils/favorites";
import { track } from "@/utils/events";
import { friendlyError } from "@/utils/supabase";
import { useCatalogStore } from "@/state/catalog";
import { useAuth } from "./Account";
import "./favorites.css";

type Row = {
  url: string;
  name: string;
  description: string;
  icon: string | null;
  // Absent until the favorite_categories migration has run.
  category_id?: string | null;
};
const toFavorite = (row: Row): Favorite => ({
  url: row.url,
  name: row.name,
  desc: row.description ?? "",
  ...(row.icon ? { icon: row.icon } : {}),
  ...(row.category_id ? { category: row.category_id } : {}),
});
const toItem = ({ url, name, desc, icon, category }: Favorite) => ({
  url,
  name,
  desc,
  icon,
  category: category ?? null,
});

function trackSave(added: boolean) {
  track("favorite_change");
  if (added) track("action", "favorite_add");
}

type State = {
  items: Favorite[];
  /** `restore: true` saves the list as given (undo), without grouping new entries. */
  save: (next: Favorite[], options?: { restore?: boolean }) => Promise<boolean>;
  /** Signed in: favorites live in the account and are capped at `limit`. */
  cloud: boolean;
  syncing: boolean;
  limit: number;
  /** False when the account's database cannot store groups yet. */
  grouping: boolean;
};

const Context = createContext<State>(null);
export const useFavorites = () => useContext(Context);

export function Favorites({
  defaults,
  children,
}: {
  defaults: Site[];
  children: React.ReactNode;
}) {
  const { user, client, limit } = useAuth();
  // Lists stored by older versions may be an untouched copy of the defaults:
  // returning null makes them follow the current defaults again.
  const parse = useCallback(
    (value: string) => {
      const list = dropRetired(parseFavorites(JSON.parse(value)));
      return isDefaultList(list, defaults) ? null : list;
    },
    [defaults],
  );
  const [local, saveLocal] = useLocalStorageState<Favorite[]>("favorites.v1", {
    defaultValue: defaults,
    deserializer: parse,
    persistDefault: false,
  });
  const [stored, setStored] = useState<{
    uid: string;
    list: Favorite[];
    grouping: boolean;
  }>();
  const [notice, setNotice] = useState("");
  const confirmed = useRef<Favorite[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const latest = useRef<{ local: Favorite[]; limit: number; items: Favorite[] }>({
    local,
    limit,
    items: [],
  });
  const uid = user?.id;
  const remote = stored && stored.uid === uid ? stored.list : null;

  useEffect(() => {
    if (!client || !uid) return;
    let stale = false;
    (async () => {
      let grouping = true;
      const read = (columns: string) =>
        client
          .from("favorites")
          .select(columns)
          .order("sort_order")
          .order("id")
          .overrideTypes<Row[], { merge: false }>();
      let { data, error } = await read("url,name,description,icon,category_id");
      if (error?.code === "42703") {
        // The column does not exist yet (migration pending): read without groups.
        grouping = false;
        ({ data, error } = await read("url,name,description,icon"));
      }
      if (stale) return;
      if (error) {
        setNotice("收藏加载失败：" + friendlyError(error));
        return;
      }
      // Hidden here only; the account's rows change with the next save.
      let list = dropRetired(data.map(toFavorite));
      const flag = "favorites.imported." + uid;
      let imported = false;
      try {
        imported = localStorage.getItem(flag) === "1";
      } catch {}
      if (!data.length && !imported) {
        // First sign-in in this browser: carry the local list into the account.
        const source = latest.current.local ?? [];
        const seed = source.slice(0, latest.current.limit);
        if (seed.length) {
          const result = await client.rpc("set_favorites", {
            items: seed.map(toItem),
          });
          if (stale) return;
          if (!result.error) {
            list = (result.data as Row[]).map(toFavorite);
            if (source.length > seed.length)
              setNotice(`已同步前 ${seed.length} 个本地收藏到账号`);
          }
        }
      }
      try {
        localStorage.setItem(flag, "1");
      } catch {}
      confirmed.current = list;
      setStored({ uid, list, grouping });
    })();
    return () => {
      stale = true;
    };
  }, [client, uid]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const cloud = !!uid && !!client;
  const syncing = cloud && remote === null;
  const grouping = !cloud || stored?.grouping !== false;

  const save = useCallback(
    (requested: Favorite[], options?: { restore?: boolean }): Promise<boolean> => {
      // New catalog entries are grouped under their catalog category unless
      // a group was chosen. Uses the live catalog; without it they stay ungrouped.
      const tree = useCatalogStore.getState().tree ?? [];
      const next = options?.restore
        ? requested
        : deriveCategories(requested, latest.current.items, (url) =>
            categoryOf(url, tree),
          );
      // Undoing a removal adds nothing new.
      const added =
        !options?.restore && next.length > latest.current.items.length;
      if (!cloud) {
        saveLocal(next);
        trackSave(added);
        return Promise.resolve(true);
      }
      if (syncing) {
        setNotice("收藏同步中，请稍候");
        return Promise.resolve(false);
      }
      if (next.length > limit) {
        setNotice(`收藏已满：最多 ${limit} 个网站，请先移除一些`);
        return Promise.resolve(false);
      }
      setStored((current) => ({
        uid,
        list: next,
        grouping: current?.grouping ?? true,
      }));
      // Serialize writes so the last change always wins.
      const run = queue.current.then(async () => {
        const { data, error } = await client.rpc("set_favorites", {
          items: next.map(toItem),
        });
        if (error) {
          setNotice(
            /favorite_limit_reached/.test(error.message)
              ? `收藏已满：最多 ${limit} 个网站`
              : "保存失败：" + friendlyError(error),
          );
          setStored((current) => ({
            uid,
            list: confirmed.current,
            grouping: current?.grouping ?? true,
          }));
          return false;
        }
        confirmed.current = (data as Row[]).map(toFavorite);
        trackSave(added);
        return true;
      });
      queue.current = run.catch(() => false);
      return run;
    },
    [cloud, syncing, limit, client, saveLocal, uid],
  );

  const items = (cloud ? remote : null) ?? local ?? defaults;
  useEffect(() => {
    latest.current = { local, limit, items };
  });
  const value = useMemo(
    () => ({ items, save, cloud, syncing, limit, grouping }),
    [items, save, cloud, syncing, limit, grouping],
  );
  return (
    <Context.Provider value={value}>
      {children}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </Context.Provider>
  );
}

/** Where favorites are kept, shared by the home dashboard and /me. */
export function SyncNote() {
  const { items, cloud, syncing, limit } = useFavorites();
  const { user, openAccount } = useAuth();
  return (
    <p className="sync-note" role="status">
      {syncing ? (
        "正在同步收藏…"
      ) : cloud ? (
        `已同步到账号 · ${items.length} / ${limit} · 仅自己可见`
      ) : user ? null : (
        <>
          收藏目前只保存在本浏览器。
          <button onClick={() => openAccount("signin")}>登录</button>
          后可在多设备同步（免费版最多 {limit} 个）。
        </>
      )}
    </p>
  );
}
