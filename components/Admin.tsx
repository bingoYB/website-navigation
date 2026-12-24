"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ExternalLink, FolderPen, FolderPlus, Pencil, Plus, RefreshCw, X } from "lucide-react";
import { useAuth } from "./Account";
import { useConfirm } from "./Confirm";
import { Checkbox, Field, Form, NumberInput, SearchField, Switch } from "./form";
import AdminStats from "./AdminStats";
import Segmented from "./Segmented";
import Select from "./Select";
import { friendlyError } from "@/utils/supabase";
import { stopCounting } from "@/utils/stats";
import { refreshCatalog } from "@/state/catalog";

type Health = "ok" | "warn" | "down";
type SiteRow = {
  id: number;
  group_id: number;
  name: string;
  url: string;
  description: string | null;
  icon: string | null;
  tag: string | null;
  disabled: boolean;
  disabled_reason: "manual" | "auto" | null;
  check_status: Health | null;
  check_detail: string | null;
  checked_at: string | null;
  fail_count: number;
  sort: number;
  updated_at: string;
};
type GroupRow = {
  id: number;
  title: string;
  category_id: string;
  sort: number;
  // Present once the taxonomy migration (site_groups.slug/description) has run.
  slug?: string;
  description?: string | null;
};
type CategoryRow = { id: string; title: string; sort: number };
type Catalog = {
  sites: SiteRow[];
  groups: GroupRow[];
  categories: CategoryRow[];
  // Whether groups have slug/description columns to edit.
  groupMeta: boolean;
};
type UserRow = {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  banned: boolean;
  plan: string;
  favorite_limit: number;
  is_admin: boolean;
  favorites: number;
};

const siteColumns =
  "id,group_id,name,url,description,icon,tag,disabled,disabled_reason,check_status,check_detail,checked_at,fail_count,sort,updated_at";
const healthLabels: Record<Health, string> = { ok: "正常", warn: "需复核", down: "无法访问" };

async function loadGroups(client: SupabaseClient) {
  const full = await client
    .from("site_groups")
    .select("id,title,category_id,sort,slug,description")
    .order("sort");
  if (!full.error) return { ...full, meta: true };
  // Before the taxonomy migration the table has no slug/description columns.
  const basic = await client.from("site_groups").select("id,title,category_id,sort").order("sort");
  return { ...basic, meta: false };
}

const slugPattern = /^[a-z][a-z0-9-]*$/;

function param(name: string) {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(name) ?? "";
}

function when(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("zh-CN", {
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function host(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

type Tab = "sites" | "users" | "stats";

export default function Admin() {
  const { ready, user, client, openAccount } = useAuth();
  const [access, setAccess] = useState<{ uid: string; admin: boolean }>();
  const [tab, setTab] = useState<Tab>(() => {
    const asked = param("tab");
    return asked === "users" || asked === "stats" ? asked : "sites";
  });
  const uid = user?.id;

  useEffect(() => {
    if (!client || !uid) return;
    let stale = false;
    client.rpc("is_admin").then(({ data }) => {
      if (stale) return;
      setAccess({ uid, admin: data === true });
      if (data === true) stopCounting();
    });
    return () => {
      stale = true;
    };
  }, [client, uid]);

  if (!ready) return <p className="admin-note">正在检查登录状态…</p>;
  if (!user || !client)
    return (
      <div className="admin-note">
        <p>请使用管理员账号登录。</p>
        <button className="primary" onClick={() => openAccount("signin")}>
          登录
        </button>
      </div>
    );
  if (access?.uid !== uid) return <p className="admin-note">正在检查权限…</p>;
  if (!access.admin) return <p className="admin-note">当前账号没有管理权限。</p>;

  return (
    <>
      <Segmented<Tab>
        className="admin-tabs"
        label="管理内容"
        value={tab}
        onChange={setTab}
        options={[
          { value: "sites", label: "网站管理" },
          { value: "users", label: "用户管理" },
          { value: "stats", label: "数据" },
        ]}
      />
      {tab === "sites" && <SitesPanel client={client} />}
      {tab === "users" && <UsersPanel client={client} me={user.id} />}
      {tab === "stats" && <AdminStats client={client} />}
    </>
  );
}

/** Figure that doubles as a filter; pressing it again lifts the filter. */
function Stat({
  label,
  count,
  on,
  toggle,
}: {
  label: string;
  count: number;
  on: boolean;
  toggle: (on: boolean) => void;
}) {
  return (
    <button aria-pressed={on} onClick={() => toggle(!on)}>
      <b>{count}</b>
      {label}
    </button>
  );
}

/** Groups as options, under their category unless only one is shown. */
function groupChoices(catalog: Catalog | undefined, category = "") {
  return (catalog?.categories ?? [])
    .filter((item) => !category || item.id === category)
    .flatMap((item) =>
      (catalog?.groups ?? [])
        .filter((group) => group.category_id === item.id)
        .map((group) => ({
          value: String(group.id),
          label: group.title,
          group: category ? undefined : item.title,
        })),
    );
}

function useSelection<T>(visible: T[]) {
  const [selected, setSelected] = useState<Set<T>>(() => new Set());
  // Batch actions only ever touch rows that are currently visible.
  const chosen = visible.filter((id) => selected.has(id));
  const all = visible.length > 0 && chosen.length === visible.length;
  return {
    chosen,
    all,
    has: (id: T) => selected.has(id),
    toggle(id: T) {
      setSelected((prev) => {
        const next = new Set(prev);
        if (!next.delete(id)) next.add(id);
        return next;
      });
    },
    toggleAll() {
      setSelected(all ? new Set() : new Set(visible));
    },
    clear: () => setSelected(new Set()),
  };
}

function SitesPanel({ client }: { client: SupabaseClient }) {
  const [catalog, setCatalog] = useState<Catalog>();
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState(() => param("q"));
  const [category, setCategory] = useState("");
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState(() => param("status"));
  const [health, setHealth] = useState(() => param("health"));
  const [sort, setSort] = useState("default");
  const [editing, setEditing] = useState<SiteRow | "new" | null>(null);
  const [editingGroup, setEditingGroup] = useState<GroupRow | "new" | null>(null);

  useEffect(() => {
    let stale = false;
    Promise.all([
      client.from("sites").select(siteColumns).order("id"),
      loadGroups(client),
      client.from("categories").select("id,title,sort").order("sort"),
    ]).then(([sites, groups, categories]) => {
      if (stale) return;
      const failed = sites.error || groups.error || categories.error;
      if (failed) setError(friendlyError(failed));
      else
        setCatalog({
          sites: sites.data as SiteRow[],
          groups: groups.data as GroupRow[],
          categories: categories.data as CategoryRow[],
          groupMeta: groups.meta,
        });
    });
    return () => {
      stale = true;
    };
  }, [client, version]);

  const groups = useMemo(
    () => new Map(catalog?.groups.map((item) => [item.id, item])),
    [catalog],
  );
  const categories = useMemo(
    () => new Map(catalog?.categories.map((item) => [item.id, item])),
    [catalog],
  );
  const counts = useMemo(() => {
    const result = { all: 0, disabled: 0, auto: 0, down: 0, warn: 0 };
    for (const site of catalog?.sites ?? []) {
      result.all++;
      if (site.disabled) result.disabled++;
      if (site.disabled_reason === "auto") result.auto++;
      if (site.check_status === "down") result.down++;
      if (site.check_status === "warn") result.warn++;
    }
    return result;
  }, [catalog]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = (catalog?.sites ?? []).filter((site) => {
      const owner = groups.get(site.group_id);
      if (category && owner?.category_id !== category) return false;
      if (group && String(site.group_id) !== group) return false;
      if (status === "active" && site.disabled) return false;
      if (status === "disabled" && !site.disabled) return false;
      if ((status === "auto" || status === "manual") && site.disabled_reason !== status)
        return false;
      if (health === "unchecked" ? site.check_status : health && site.check_status !== health)
        return false;
      return (
        !needle ||
        [site.name, site.url, site.description, site.tag].some((value) =>
          value?.toLowerCase().includes(needle),
        )
      );
    });
    if (sort === "updated") list.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    if (sort === "fails") list.sort((a, b) => b.fail_count - a.fail_count || a.id - b.id);
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    return list;
  }, [catalog, groups, query, category, group, status, health, sort]);

  const selection = useSelection(rows.map((site) => site.id));
  const chosen = selection.chosen;
  const { ask, dialog: confirmation } = useConfirm();

  async function apply(label: string, action: () => PromiseLike<{ error: unknown }>) {
    setBusy(true);
    setError("");
    setNotice("");
    const { error } = await action();
    setBusy(false);
    if (error) return setError(friendlyError(error));
    selection.clear();
    setNotice(label);
    setVersion((value) => value + 1);
    refreshCatalog();
  }

  async function remove() {
    const names = rows.filter((site) => chosen.includes(site.id)).map((site) => site.name);
    const yes = await ask({
      title: `删除 ${names.length} 个网站？`,
      text: "网站会从目录里移除，无法恢复。只是打不开的网站，可以改用「标记失效」。",
      items: names,
      action: "删除",
    });
    if (!yes) return;
    apply(`已删除 ${names.length} 个网站`, () =>
      client.from("sites").delete().in("id", chosen),
    );
  }


  return (
    <section aria-label="网站管理">
      {confirmation}
      <div className="admin-stats">
        <p>
          <b>{counts.all}</b>全部网站
        </p>
        <Stat
          label="已失效"
          count={counts.disabled}
          on={status === "disabled" && !health}
          toggle={(on) => (setStatus(on ? "disabled" : ""), setHealth(""))}
        />
        <Stat
          label="自动标记"
          count={counts.auto}
          on={status === "auto" && !health}
          toggle={(on) => (setStatus(on ? "auto" : ""), setHealth(""))}
        />
        <Stat
          label="无法访问"
          count={counts.down}
          on={health === "down" && !status}
          toggle={(on) => (setHealth(on ? "down" : ""), setStatus(""))}
        />
        <Stat
          label="需复核"
          count={counts.warn}
          on={health === "warn" && !status}
          toggle={(on) => (setHealth(on ? "warn" : ""), setStatus(""))}
        />
      </div>
      <div className="admin-toolbar">
        <SearchField
          label="搜索网站"
          placeholder="搜索名称、网址、简介、标签"
          value={query}
          onChange={setQuery}
          slash
        />
        <Select
          aria-label="分类"
          value={category}
          onChange={(value) => {
            setCategory(value);
            setGroup("");
          }}
          options={[
            { value: "", label: "全部分类" },
            ...(catalog?.categories ?? []).map((item) => ({
              value: item.id,
              label: item.title,
              cat: item.id,
            })),
          ]}
        />
        <Select
          aria-label="分组"
          value={group}
          onChange={setGroup}
          options={[
            { value: "", label: "全部分组" },
            ...groupChoices(catalog, category),
          ]}
        />
        <Select
          aria-label="状态"
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: "全部状态" },
            { value: "active", label: "正常展示" },
            { value: "disabled", label: "已失效（全部）" },
            { value: "auto", label: "巡检自动标记" },
            { value: "manual", label: "手动标记" },
          ]}
        />
        <Select
          aria-label="巡检结果"
          value={health}
          onChange={setHealth}
          options={[
            { value: "", label: "全部巡检结果" },
            { value: "ok", label: "正常" },
            { value: "warn", label: "需复核" },
            { value: "down", label: "无法访问" },
            { value: "unchecked", label: "未检查" },
          ]}
        />
        <Select
          aria-label="排序"
          value={sort}
          onChange={setSort}
          options={[
            { value: "default", label: "按添加顺序" },
            { value: "updated", label: "最近更新" },
            { value: "fails", label: "连续失败次数" },
            { value: "name", label: "名称" },
          ]}
        />
        <button className="plain" onClick={() => setVersion((value) => value + 1)}>
          <RefreshCw size={15} aria-hidden="true" />
          刷新
        </button>
        <button className="primary" onClick={() => setEditing("new")}>
          <Plus size={15} aria-hidden="true" />
          新增网站
        </button>
      </div>

      <div className="admin-batch" aria-live="polite">
        <span>
          显示 {rows.length} 个{chosen.length > 0 && `，已选 ${chosen.length} 个`}
        </span>
        {catalog?.groupMeta && group && (
          <button
            className="admin-group"
            onClick={() => setEditingGroup(groups.get(Number(group)) ?? null)}
          >
            <FolderPen size={15} aria-hidden="true" />
            编辑分组
          </button>
        )}
        {catalog?.groupMeta && category && !group && (
          <button className="admin-group" onClick={() => setEditingGroup("new")}>
            <FolderPlus size={15} aria-hidden="true" />
            新增分组
          </button>
        )}
        {chosen.length > 0 && (
          <>
            <button
              className="plain"
              disabled={busy}
              onClick={() =>
                apply(`已将 ${chosen.length} 个网站标记为失效`, () =>
                  client
                    .from("sites")
                    .update({ disabled: true, disabled_reason: "manual" })
                    .in("id", chosen),
                )
              }
            >
              标记失效
            </button>
            <button
              className="plain"
              disabled={busy}
              onClick={() =>
                apply(`已恢复 ${chosen.length} 个网站`, () =>
                  client.from("sites").update({ disabled: false }).in("id", chosen),
                )
              }
            >
              恢复正常
            </button>
            <button className="plain danger" disabled={busy} onClick={remove}>
              删除
            </button>
          </>
        )}
        {notice && <span className="admin-notice">{notice}</span>}
        {error && <span className="form-error">{error}</span>}
      </div>

      {!catalog && !error ? (
        <p className="admin-note">正在加载…</p>
      ) : (
        <div className="admin-table">
          <table>
            <thead>
              <tr>
                <th>
                  <Checkbox
                    aria-label="全选当前结果"
                    checked={selection.all}
                    indeterminate={!selection.all && chosen.length > 0}
                    onChange={selection.toggleAll}
                  />
                </th>
                <th>网站</th>
                <th>分类</th>
                <th>状态</th>
                <th>巡检</th>
                <th>
                  <span className="sr-only">操作</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((site) => {
                const owner = groups.get(site.group_id);
                return (
                  <tr key={site.id} className={selection.has(site.id) ? "selected" : undefined}>
                    <td>
                      <Checkbox
                        aria-label={"选择 " + site.name}
                        checked={selection.has(site.id)}
                        onChange={() => selection.toggle(site.id)}
                      />
                    </td>
                    <td className="admin-site">
                      <strong>{site.name}</strong>
                      <a href={site.url} target="_blank" rel="noopener noreferrer">
                        {host(site.url)}
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    </td>
                    <td className="admin-muted admin-nowrap">
                      {categories.get(owner?.category_id ?? "")?.title}
                      <br />
                      {owner?.title}
                    </td>
                    <td>
                      {site.disabled ? (
                        <span className="badge off">
                          {site.disabled_reason === "auto" ? "自动失效" : "手动失效"}
                        </span>
                      ) : (
                        <span className="badge ok">展示中</span>
                      )}
                    </td>
                    <td className="admin-muted">
                      {site.check_status ? (
                        <>
                          <span className={"badge " + site.check_status}>
                            {healthLabels[site.check_status]}
                            {site.fail_count > 0 && ` ×${site.fail_count}`}
                          </span>
                          <br />
                          <span title={site.check_detail ?? ""}>
                            {site.check_detail} · {when(site.checked_at)}
                          </span>
                        </>
                      ) : (
                        "未检查"
                      )}
                    </td>
                    <td>
                      <button
                        className="icon-button"
                        aria-label={"编辑 " + site.name}
                        onClick={() => setEditing(site)}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {catalog && rows.length === 0 && <p className="admin-note">没有符合条件的网站。</p>}
        </div>
      )}

      {editingGroup && catalog && (
        <GroupEditor
          group={editingGroup}
          category={category}
          catalog={catalog}
          client={client}
          close={() => setEditingGroup(null)}
          saved={(label) => {
            setEditingGroup(null);
            setNotice(label);
            setVersion((value) => value + 1);
            refreshCatalog();
          }}
        />
      )}

      {editing && catalog && (
        <SiteEditor
          site={editing}
          defaultGroup={group}
          catalog={catalog}
          client={client}
          close={() => setEditing(null)}
          saved={(label) => {
            setEditing(null);
            setNotice(label);
            setVersion((value) => value + 1);
            refreshCatalog();
          }}
        />
      )}
    </section>
  );
}

function SiteEditor({
  site,
  defaultGroup,
  catalog,
  client,
  close,
  saved,
}: {
  site: SiteRow | "new";
  // The group filter, preselected for new sites.
  defaultGroup: string;
  catalog: Catalog;
  client: SupabaseClient;
  close: () => void;
  saved: (label: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const current = site === "new" ? null : site;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const groupId = Number(form.get("group_id"));
    const row = {
      name: text("name"),
      url: text("url"),
      description: text("description"),
      icon: text("icon") || null,
      tag: text("tag") || null,
      group_id: groupId,
      disabled: form.get("disabled") === "on",
    };
    try {
      if (!/^https?:$/.test(new URL(row.url).protocol)) throw new Error();
    } catch {
      return setError("网址需以 http:// 或 https:// 开头");
    }
    setBusy(true);
    setError("");
    const sort =
      Math.max(-1, ...catalog.sites.filter((s) => s.group_id === groupId).map((s) => s.sort)) + 1;
    const { error } = current
      ? await client.from("sites").update(row).eq("id", current.id)
      : await client.from("sites").insert({ ...row, sort });
    setBusy(false);
    if (error) return setError(friendlyError(error));
    saved(current ? "已保存 " + row.name : "已新增 " + row.name);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="site-editor-title"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close();
      }}
    >
      <div className="dialog-body">
        <div className="section-head">
          <h2 id="site-editor-title">{current ? "编辑网站" : "新增网站"}</h2>
          <button className="icon" aria-label="关闭" onClick={() => dialog.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <Form onSubmit={submit}>
          <Field label="名称">
            <input name="name" required maxLength={60} defaultValue={current?.name} />
          </Field>
          <Field label="网址">
            <input
              name="url"
              type="url"
              required
              placeholder="https://"
              defaultValue={current?.url}
            />
          </Field>
          <Field label="简介" count>
            <textarea
              name="description"
              rows={2}
              required
              maxLength={200}
              defaultValue={current?.description ?? ""}
            />
          </Field>
          <Field label="分组">
            <Select
              name="group_id"
              defaultValue={String(current?.group_id ?? defaultGroup) || undefined}
              options={groupChoices(catalog)}
            />
          </Field>
          <div className="admin-pair">
            <Field label="标签" optional>
              <input name="tag" maxLength={20} defaultValue={current?.tag ?? ""} />
            </Field>
            <Field label="图标" optional>
              <input name="icon" defaultValue={current?.icon ?? ""} />
            </Field>
          </div>
          <Switch
            name="disabled"
            label="标记为失效"
            hint="页面显示「暂时失效」，不可点击"
            defaultChecked={current?.disabled}
          />
          {current?.check_status && (
            <p className="form-note">
              最近巡检：{healthLabels[current.check_status]} · {current.check_detail} ·{" "}
              {when(current.checked_at)}
            </p>
          )}
          {error && <p className="form-error">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "正在保存…" : "保存"}
          </button>
        </Form>
      </div>
    </dialog>
  );
}

function GroupEditor({
  group,
  category,
  catalog,
  client,
  close,
  saved,
}: {
  group: GroupRow | "new";
  // The category filter; new groups are created there.
  category: string;
  catalog: Catalog;
  client: SupabaseClient;
  close: () => void;
  saved: (label: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const current = group === "new" ? null : group;
  const categoryId = current?.category_id ?? category;
  const siblings = catalog.groups.filter((item) => item.category_id === categoryId);
  const [slug, setSlug] = useState(current?.slug ?? "");

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const row = {
      title: text("title"),
      slug: text("slug"),
      description: text("description") || null,
      sort: Number(text("sort") || 0),
    };
    if (!slugPattern.test(row.slug))
      return setError("标识只能用小写字母、数字和连字符，且以字母开头");
    if (!Number.isInteger(row.sort)) return setError("排序需为整数");
    setBusy(true);
    setError("");
    const { error } = current
      ? await client.from("site_groups").update(row).eq("id", current.id)
      : await client.from("site_groups").insert({ ...row, category_id: categoryId });
    setBusy(false);
    if (error) return setError(friendlyError(error));
    saved((current ? "已保存分组 " : "已新增分组 ") + row.title);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="group-editor-title"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close();
      }}
    >
      <div className="dialog-body">
        <div className="section-head">
          <h2 id="group-editor-title">
            {(current ? "编辑分组" : "新增分组") +
              " · " +
              (catalog.categories.find((item) => item.id === categoryId)?.title ?? categoryId)}
          </h2>
          <button className="icon" aria-label="关闭" onClick={() => dialog.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <Form onSubmit={submit}>
          <div className="admin-pair">
            <Field label="标题">
              <input name="title" required maxLength={20} defaultValue={current?.title} />
            </Field>
            <Field label="排序">
              <NumberInput
                name="sort"
                step={1}
                required
                defaultValue={
                  current?.sort ?? Math.max(-1, ...siblings.map((item) => item.sort)) + 1
                }
              />
            </Field>
          </div>
          <Field
            label="标识"
            hint={
              <>
                链接为 /nav/{categoryId}#{slug || "标识"}
                {current?.slug && "。修改后旧链接不再定位到这个分组。"}
              </>
            }
          >
            <input
              name="slug"
              required
              maxLength={40}
              pattern={"[a-z][a-z0-9\\-]*"}
              data-invalid="只能用小写字母、数字和连字符，且以字母开头"
              placeholder="例如 devtools"
              value={slug}
              onChange={(e) => setSlug(e.target.value.trim().toLowerCase())}
            />
          </Field>
          <Field label="简介" optional count hint="显示在分组标题下">
            <textarea
              name="description"
              rows={2}
              maxLength={300}
              defaultValue={current?.description ?? ""}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "正在保存…" : "保存"}
          </button>
        </Form>
      </div>
    </dialog>
  );
}

function UsersPanel({ client, me }: { client: SupabaseClient; me: string }) {
  const [users, setUsers] = useState<UserRow[]>();
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [plan, setPlan] = useState("");
  const [state, setState] = useState("");
  const [sort, setSort] = useState("created");
  const [nextPlan, setNextPlan] = useState("");
  const [nextLimit, setNextLimit] = useState("");

  useEffect(() => {
    let stale = false;
    client.rpc("admin_list_users").then(({ data, error }) => {
      if (stale) return;
      if (error) setError(friendlyError(error));
      else setUsers(data as UserRow[]);
    });
    return () => {
      stale = true;
    };
  }, [client, version]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = (users ?? []).filter((user) => {
      if (plan && user.plan !== plan) return false;
      if (state === "active" && user.banned) return false;
      if (state === "banned" && !user.banned) return false;
      if (state === "admin" && !user.is_admin) return false;
      return !needle || user.email.toLowerCase().includes(needle);
    });
    if (sort === "signin")
      list.sort((a, b) => (b.last_sign_in_at ?? "").localeCompare(a.last_sign_in_at ?? ""));
    if (sort === "favorites") list.sort((a, b) => b.favorites - a.favorites);
    return list;
  }, [users, query, plan, state, sort]);

  const selection = useSelection(rows.map((user) => user.id));
  const chosen = selection.chosen;
  const { ask, dialog: confirmation } = useConfirm();

  async function apply(label: string, params: Record<string, unknown>, rpc = "admin_update_users") {
    setBusy(true);
    setError("");
    setNotice("");
    const { error } = await client.rpc(rpc, { ids: chosen, ...params });
    setBusy(false);
    if (error) return setError(friendlyError(error));
    selection.clear();
    setNotice(label);
    setVersion((value) => value + 1);
  }

  function updatePlan() {
    const limit = nextLimit ? Number(nextLimit) : null;
    if (!nextPlan && limit === null) return setError("请选择套餐或填写收藏上限");
    if (limit !== null && !(Number.isInteger(limit) && limit >= 0 && limit <= 10000))
      return setError("收藏上限需为 0 到 10000 的整数");
    apply(`已更新 ${chosen.length} 个用户`, {
      new_plan: nextPlan || null,
      new_limit: limit,
    });
  }

  async function remove() {
    const emails = rows.filter((user) => chosen.includes(user.id)).map((user) => user.email);
    const yes = await ask({
      title: `删除 ${emails.length} 个用户？`,
      text: "账号和收藏会一并删除，无法恢复。",
      items: emails,
      action: "删除",
    });
    if (!yes) return;
    apply(`已删除 ${emails.length} 个用户`, {}, "admin_delete_users");
  }

  const total = users?.length ?? 0;
  const pro = users?.filter((user) => user.plan === "pro").length ?? 0;
  const banned = users?.filter((user) => user.banned).length ?? 0;

  return (
    <section aria-label="用户管理">
      {confirmation}
      <div className="admin-stats">
        <p>
          <b>{total}</b>全部用户
        </p>
        <Stat
          label="高级版"
          count={pro}
          on={plan === "pro" && !state}
          toggle={(on) => (setPlan(on ? "pro" : ""), setState(""))}
        />
        <Stat
          label="已封禁"
          count={banned}
          on={state === "banned" && !plan}
          toggle={(on) => (setState(on ? "banned" : ""), setPlan(""))}
        />
      </div>
      <div className="admin-toolbar">
        <SearchField
          label="搜索用户"
          placeholder="搜索邮箱"
          value={query}
          onChange={setQuery}
          slash
        />
        <Select
          aria-label="套餐"
          value={plan}
          onChange={setPlan}
          options={[
            { value: "", label: "全部套餐" },
            { value: "free", label: "免费版" },
            { value: "pro", label: "高级版" },
          ]}
        />
        <Select
          aria-label="账号状态"
          value={state}
          onChange={setState}
          options={[
            { value: "", label: "全部账号" },
            { value: "active", label: "正常" },
            { value: "banned", label: "已封禁" },
            { value: "admin", label: "管理员" },
          ]}
        />
        <Select
          aria-label="排序"
          value={sort}
          onChange={setSort}
          options={[
            { value: "created", label: "最近注册" },
            { value: "signin", label: "最近登录" },
            { value: "favorites", label: "收藏最多" },
          ]}
        />
        <button className="plain" onClick={() => setVersion((value) => value + 1)}>
          <RefreshCw size={15} aria-hidden="true" />
          刷新
        </button>
      </div>

      <div className="admin-batch" aria-live="polite">
        <span>
          显示 {rows.length} 个{chosen.length > 0 && `，已选 ${chosen.length} 个`}
        </span>
        {chosen.length > 0 && (
          <>
            <Select
              aria-label="改为套餐"
              value={nextPlan}
              onChange={setNextPlan}
              options={[
                { value: "", label: "套餐不变" },
                { value: "free", label: "免费版" },
                { value: "pro", label: "高级版" },
              ]}
            />
            <NumberInput
              min={0}
              max={10000}
              step={10}
              placeholder="收藏上限"
              aria-label="收藏上限"
              value={nextLimit}
              onChange={(e) => setNextLimit(e.target.value)}
            />
            <button className="plain" disabled={busy} onClick={updatePlan}>
              应用
            </button>
            <button
              className="plain"
              disabled={busy}
              onClick={() => apply(`已封禁 ${chosen.length} 个用户`, { ban: true })}
            >
              封禁
            </button>
            <button
              className="plain"
              disabled={busy}
              onClick={() => apply(`已解封 ${chosen.length} 个用户`, { ban: false })}
            >
              解封
            </button>
            <button className="plain danger" disabled={busy} onClick={remove}>
              删除
            </button>
          </>
        )}
        {notice && <span className="admin-notice">{notice}</span>}
        {error && <span className="form-error">{error}</span>}
      </div>

      {!users && !error ? (
        <p className="admin-note">正在加载…</p>
      ) : (
        <div className="admin-table">
          <table>
            <thead>
              <tr>
                <th>
                  <Checkbox
                    aria-label="全选当前结果"
                    checked={selection.all}
                    indeterminate={!selection.all && chosen.length > 0}
                    onChange={selection.toggleAll}
                  />
                </th>
                <th>邮箱</th>
                <th>套餐</th>
                <th>收藏</th>
                <th>注册</th>
                <th>最近登录</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((user) => (
                <tr key={user.id} className={selection.has(user.id) ? "selected" : undefined}>
                  <td>
                    <Checkbox
                      aria-label={"选择 " + user.email}
                      checked={selection.has(user.id)}
                      onChange={() => selection.toggle(user.id)}
                    />
                  </td>
                  <td className="admin-site">
                    <strong>{user.email}</strong>
                    {user.id === me && <span className="admin-muted">（我）</span>}
                  </td>
                  <td>{user.plan === "pro" ? "高级版" : "免费版"}</td>
                  <td>
                    {user.favorites} / {user.favorite_limit}
                  </td>
                  <td className="admin-muted">{when(user.created_at)}</td>
                  <td className="admin-muted">{when(user.last_sign_in_at)}</td>
                  <td>
                    {user.is_admin && <span className="badge ok">管理员</span>}
                    {user.banned ? (
                      <span className="badge off">已封禁</span>
                    ) : (
                      !user.is_admin && <span className="badge">正常</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users && rows.length === 0 && <p className="admin-note">没有符合条件的用户。</p>}
        </div>
      )}
    </section>
  );
}
