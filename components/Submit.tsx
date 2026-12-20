"use client";
import { useEffect, useRef, useState } from "react";
import { X, ArrowUpRight } from "lucide-react";
import { apiBase, repoUrl } from "@/utils/config";
import { categoryOptions, parseSubmission } from "@/utils/submission";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id?: string) => void;
    };
  }
}

const event = "open-submit";
type Prefill = { url: string; name?: string; desc?: string; category?: string };
/**
 * Opens the dialog. Pass a prefill to suggest a site (for example a custom
 * favorite); anything else, such as a click event, opens an empty form.
 */
export const openSubmit = (prefill?: Prefill | unknown) =>
  window.dispatchEvent(new CustomEvent(event, { detail: prefill }));

function readPrefill(detail: unknown): (Prefill & { id: number }) | undefined {
  if (!detail || typeof detail !== "object" || !("url" in detail)) return;
  const { url, name, desc, category } = detail as Record<string, unknown>;
  if (typeof url !== "string") return;
  const text = (value: unknown, max: number) =>
    typeof value === "string" ? value.slice(0, max) : "";
  return {
    id: Date.now(),
    url: text(url, 2048),
    name: text(name, 40),
    desc: text(desc, 200),
    category: (categoryOptions as readonly unknown[]).includes(category)
      ? (category as string)
      : "不确定",
  };
}

let turnstileScript: Promise<void> | undefined;
function loadTurnstile() {
  turnstileScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      turnstileScript = undefined;
      reject(new Error("turnstile"));
    };
    document.head.append(script);
  });
  return turnstileScript;
}

type Status =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "error"; message: string; issue?: string }
  | { kind: "done"; issue: string };

export default function Submit() {
  const dialog = useRef<HTMLDialogElement>(null);
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<{ enabled: boolean; siteKey: string | null }>();
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [prefill, setPrefill] = useState<Prefill & { id: number }>();

  useEffect(() => {
    const show = (e: Event) => {
      setPrefill(readPrefill((e as CustomEvent).detail));
      setStatus({ kind: "idle" });
      setOpen(true);
      dialog.current?.showModal();
    };
    window.addEventListener(event, show);
    return () => window.removeEventListener(event, show);
  }, []);

  useEffect(() => {
    if (!open || config) return;
    fetch(apiBase + "/api/submit")
      .then((r) => (r.ok ? r.json() : { enabled: false, siteKey: null }))
      .catch(() => ({ enabled: false, siteKey: null }))
      .then(setConfig);
  }, [open, config]);

  useEffect(() => {
    if (!open || !config?.enabled || !config.siteKey || status.kind === "done") return;
    let cancelled = false;
    loadTurnstile()
      .then(() => {
        if (cancelled || !widget.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(widget.current, {
          sitekey: config.siteKey,
          language: "zh-cn",
          theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
          callback: (value: string) => setToken(value),
          "expired-callback": () => setToken(""),
          "error-callback": () => setToken(""),
        });
      })
      .catch(() =>
        setStatus({ kind: "error", message: "人机验证加载失败，请检查网络后重试" }),
      );
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
      setToken("");
    };
  }, [open, config, status.kind]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = parseSubmission(form);
    if (parsed.ok === false) {
      setStatus({ kind: "error", message: parsed.error });
      return;
    }
    if (!token) {
      setStatus({ kind: "error", message: "请先完成人机验证" });
      return;
    }
    setStatus({ kind: "busy" });
    try {
      const response = await fetch(apiBase + "/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed.value, website: form.website, token }),
      });
      const result = await response.json();
      if (response.ok) setStatus({ kind: "done", issue: result.issue });
      else {
        setStatus({ kind: "error", message: result.error || "提交失败", issue: result.issue });
        if (widgetId.current) window.turnstile?.reset(widgetId.current);
        setToken("");
      }
    } catch {
      setStatus({ kind: "error", message: "网络连接失败，请稍后重试" });
    }
  }

  const offline = config && !config.enabled;
  return (
    <dialog
      ref={dialog}
      aria-labelledby="submit-title"
      onClose={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialog.current.close();
      }}
    >
      <div className="dialog-body">
        <div className="section-head">
          <h2 id="submit-title">推荐网站</h2>
          <button className="icon" aria-label="关闭" onClick={() => dialog.current.close()}>
            <X />
          </button>
        </div>
        {status.kind === "done" ? (
          <div className="form">
            <p className="form-note" role="status">
              提交成功！推荐会在 GitHub 公开审核，通过后加入导航。
            </p>
            {status.issue && (
              <a className="form-link" href={status.issue} target="_blank" rel="noreferrer">
                查看审核进度
                <ArrowUpRight size={14} />
              </a>
            )}
            <button className="primary" onClick={() => dialog.current.close()}>
              完成
            </button>
          </div>
        ) : (
          <form
            className="form"
            onSubmit={submit}
            // A prefilled open starts from fresh fields; a plain open keeps what was typed.
            key={prefill ? "prefill-" + prefill.id : "blank"}
          >
            <p className="form-note">
              推荐内容会以 Issue 形式公开在 GitHub，请勿填写联系方式等个人信息。
            </p>
            <label>
              网址
              <input
                name="url"
                type="url"
                required
                placeholder="https://"
                maxLength={2048}
                defaultValue={prefill?.url}
              />
            </label>
            <label>
              网站名称
              <input name="name" required maxLength={40} defaultValue={prefill?.name} />
            </label>
            <label>
              一句话简介
              <textarea
                name="desc"
                required
                minLength={6}
                maxLength={200}
                rows={3}
                defaultValue={prefill?.desc}
              />
            </label>
            <label>
              建议分类
              <select name="category" defaultValue={prefill?.category ?? "不确定"}>
                {categoryOptions.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <label>
              补充说明（可选）
              <textarea name="note" maxLength={500} rows={2} placeholder="是否免费、需不需要注册等" />
            </label>
            <label className="trap" aria-hidden="true">
              网站
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
            <div ref={widget} className="captcha" />
            {offline && (
              <p className="form-error" role="alert">
                在线提交暂未开放，可以先到 GitHub 提交。
              </p>
            )}
            {status.kind === "error" && (
              <p className="form-error" role="alert">
                {status.message}
                {status.issue && (
                  <>
                    {" "}
                    <a href={status.issue} target="_blank" rel="noreferrer">
                      查看
                    </a>
                  </>
                )}
              </p>
            )}
            <button className="primary" type="submit" disabled={status.kind === "busy" || !config?.enabled}>
              {status.kind === "busy" ? "提交中…" : "提交推荐"}
            </button>
            <div className="form-links">
              <a href={repoUrl + "/issues/new?template=site-submission.yml"} target="_blank" rel="noreferrer">
                或者在 GitHub 提交
              </a>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
