"use client";
import { useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { RefreshCw } from "lucide-react";
import Segmented from "./Segmented";
import { friendlyError } from "@/utils/supabase";
import { chinaDay } from "@/utils/stats";

type Row = { day: string; metric: string; label: string; total: number };

const pageSize = 1000; // max_rows of the Data API

/** The last 30 days and all of this month, plus every day's first visits. */
async function loadCounts(client: SupabaseClient, since: string) {
  const rows: Row[] = [];
  for (;;) {
    const { data, error } = await client
      .from("daily_counts")
      .select("day,metric,label,total")
      .in("metric", ["visitor", "click", "source", "landing"])
      .or(`day.gte.${since},and(metric.eq.visitor,label.eq.new)`)
      .order("day", { ascending: false })
      .order("metric")
      .order("label")
      .range(rows.length, rows.length + pageSize - 1)
      .overrideTypes<Row[], { merge: false }>();
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

/** Day `count` days before today, in China like the stored days. */
const daysAgo = (count: number) => chinaDay(Date.now() - count * 86400000);

const sourceNames: Record<string, string> = {
  direct: "直接访问",
  google: "Google",
  bing: "必应",
  baidu: "百度",
  so: "360 搜索",
  sogou: "搜狗",
  github: "GitHub",
  v2ex: "V2EX",
  zhihu: "知乎",
  juejin: "掘金",
  social: "社交平台",
  ai: "AI 助手",
  other: "其他",
};

const columns: { title: string; metric: string; label?: string }[] = [
  { title: "访客", metric: "visitor", label: "day" },
  { title: "新访客", metric: "visitor", label: "new" },
  { title: "活跃", metric: "visitor", label: "active" },
  { title: "出站点击", metric: "click" },
];

export default function AdminStats({ client }: { client: SupabaseClient }) {
  const [rows, setRows] = useState<Row[]>();
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [span, setSpan] = useState<"7" | "30">("7");

  useEffect(() => {
    let stale = false;
    // On the 31st the month starts one day before the last 30 days.
    loadCounts(client, daysAgo(30)).then(
      (data) => {
        if (stale) return;
        setRows(data);
        setError("");
      },
      (failure) => {
        if (stale) return;
        setError(
          // The table does not exist yet.
          ["PGRST205", "42P01"].includes(failure?.code)
            ? "统计表还没有建立，执行 daily_counts 迁移后这里会显示数据。"
            : friendlyError(failure),
        );
      },
    );
    return () => {
      stale = true;
    };
  }, [client, version]);

  const report = useMemo(() => {
    const sum = (metric: string, label?: string, day = "") =>
      (rows ?? []).reduce(
        (total, row) =>
          row.metric === metric &&
          (!label || row.label === label) &&
          row.day.startsWith(day)
            ? total + row.total
            : total,
        0,
      );
    const today = daysAgo(0);
    const month = today.slice(0, 7);
    const days = Array.from({ length: 30 }, (_, i) => {
      const day = daysAgo(i);
      return { day, totals: columns.map((c) => sum(c.metric, c.label, day)) };
    });
    return {
      tiles: [
        ["今日访客", sum("visitor", "day", today)],
        ["本月访客", sum("visitor", "month", month)],
        ["本月活跃", sum("visitor", "active_month", month)],
        ["累计新访客", sum("visitor", "new")],
      ] as const,
      days,
      peaks: columns.map((_, i) => Math.max(...days.map((d) => d.totals[i]))),
    };
  }, [rows]);

  function top(metric: string): [string, number][] {
    const since = daysAgo(Number(span) - 1);
    const totals = new Map<string, number>();
    for (const row of rows ?? [])
      if (row.metric === metric && row.day >= since)
        totals.set(row.label, (totals.get(row.label) ?? 0) + row.total);
    return [...totals].sort((a, b) => b[1] - a[1]).slice(0, 10);
  }

  if (error) return <p className="admin-note">{error}</p>;
  if (!rows) return <p className="admin-note">正在加载…</p>;
  return (
    <section aria-label="数据">
      <div className="admin-stats">
        {report.tiles.map(([label, total]) => (
          <p key={label}>
            <b>{total}</b>
            {label}
          </p>
        ))}
      </div>
      <div className="admin-toolbar admin-span">
        <Segmented<"7" | "30">
          label="来源和落地页的时间范围"
          value={span}
          onChange={setSpan}
          options={[
            { value: "7", label: "近 7 天" },
            { value: "30", label: "近 30 天" },
          ]}
        />
        <button className="plain" onClick={() => setVersion((value) => value + 1)}>
          <RefreshCw size={15} />
          刷新
        </button>
      </div>
      <div className="admin-tops">
        <Top
          title="来源"
          rows={top("source").map(([label, total]) => [
            sourceNames[label] ?? label.replace(/^ref:/, "渠道 "),
            total,
          ])}
        />
        <Top
          title="落地页"
          rows={top("landing").map(([label, total]) => [
            label === "other" ? "其他" : label,
            total,
          ])}
        />
      </div>
      <div className="admin-table admin-days">
        <table>
          <thead>
            <tr>
              <th>日期</th>
              {columns.map(({ title }) => (
                <th key={title}>{title}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.days.map(({ day, totals }) => (
              <tr key={day}>
                <td className="admin-muted admin-nowrap">{day}</td>
                {totals.map((total, i) => (
                  <td key={columns[i].title}>
                    <Bar value={total} peak={report.peaks[i]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="admin-note">
        按北京时间统计。开启 DNT 或 GPC 的浏览器、自动化程序和管理员本人的访问不计入。
      </p>
    </section>
  );
}

function Bar({ value, peak }: { value: number; peak: number }) {
  return (
    <span className="admin-bar">
      {value}
      <i style={{ width: `${peak ? (value / peak) * 100 : 0}%` }} />
    </span>
  );
}

function Top({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div className="admin-table">
      <table>
        <thead>
          <tr>
            <th>{title}</th>
            <th>会话</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, total]) => (
            <tr key={name}>
              <td>{name}</td>
              <td>
                <Bar value={total} peak={rows[0][1]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="admin-note">还没有数据。</p>}
    </div>
  );
}
