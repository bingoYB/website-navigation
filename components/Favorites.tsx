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
import { siteSchema } from "@/data/schema";
import { friendlyError } from "@/utils/supabase";
import { useAuth } from "./Account";

const parse = (value: string) => siteSchema.array().parse(JSON.parse(value));

type Row = {
  url: string;
  name: string;
  description: string;
  icon: string | null;
};
const toSite = (row: Row): Site => ({
  url: row.url,
  name: row.name,
  desc: row.description || row.name,
  ...(row.icon ? { icon: row.icon } : {}),
});
const toItem = ({ url, name, desc, icon }: Site) => ({ url, name, desc, icon });

type State = {
  items: Site[];
  save: (next: Site[]) => Promise<boolean>;
  /** Signed in: favorites live in the account and are capped at `limit`. */
  cloud: boolean;
  syncing: boolean;
  limit: number;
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
  const [local, saveLocal] = useLocalStorageState<Site[]>("favorites.v1", {
    defaultValue: defaults,
    deserializer: parse,
  });
  const [stored, setStored] = useState<{ uid: string; list: Site[] }>();
  const [notice, setNotice] = useState("");
  const confirmed = useRef<Site[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const latest = useRef({ local, limit });
  useEffect(() => {
    latest.current = { local, limit };
  });
  const uid = user?.id;
  const remote = stored && stored.uid === uid ? stored.list : null;

  useEffect(() => {
    if (!client || !uid) return;
    let stale = false;
    (async () => {
      const { data, error } = await client
        .from("favorites")
        .select("url,name,description,icon")
        .order("sort_order")
        .order("id");
      if (stale) return;
      if (error) {
        setNotice("收藏加载失败：" + friendlyError(error));
        return;
      }
      let list = (data as Row[]).map(toSite);
      const flag = "favorites.imported." + uid;
      let imported = false;
      try {
        imported = localStorage.getItem(flag) === "1";
      } catch {}
      if (!list.length && !imported) {
        // First sign-in in this browser: carry the local list into the account.
        const source = latest.current.local ?? [];
        const seed = source.slice(0, latest.current.limit);
        if (seed.length) {
          const result = await client.rpc("set_favorites", {
            items: seed.map(toItem),
          });
          if (stale) return;
          if (!result.error) {
            list = (result.data as Row[]).map(toSite);
            if (source.length > seed.length)
              setNotice(`已同步前 ${seed.length} 个本地收藏到账号`);
          }
        }
      }
      try {
        localStorage.setItem(flag, "1");
      } catch {}
      confirmed.current = list;
      setStored({ uid, list });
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

  const save = useCallback(
    (next: Site[]): Promise<boolean> => {
      if (!cloud) {
        saveLocal(next);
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
      setStored({ uid, list: next });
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
          setStored({ uid, list: confirmed.current });
          return false;
        }
        confirmed.current = (data as Row[]).map(toSite);
        return true;
      });
      queue.current = run.catch(() => false);
      return run;
    },
    [cloud, syncing, limit, client, saveLocal, uid],
  );

  const items = (cloud ? remote : null) ?? local ?? defaults;
  const value = useMemo(
    () => ({ items, save, cloud, syncing, limit }),
    [items, save, cloud, syncing, limit],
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
