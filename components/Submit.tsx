"use client";
import { useEffect, useRef, useState } from "react";
import { X, ArrowUpRight, Star } from "lucide-react";
import { apiBase, repoUrl } from "@/utils/config";
import { track } from "@/utils/events";
import { categoryOptions, parseSubmission } from "@/utils/submission";
import { promotion } from "@/data/promotion";
import { topCategories } from "@/data/taxonomy";
import IntentLink from "./IntentLink";
import { Field, Form } from "./form";
import Select from "./Select";
import type { SubmitRequest } from "./SubmitHost";

const categorySelect = categoryOptions.map((title) => ({
  value: title,
  label: title,
  cat: topCategories.find((category) => category.title === title)?.id,
}));

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id?: string) => void;
    };
  }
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

/** The ask for a star, on the form and after sending. Its link covers the card. */
function StarAsk() {
  return (
    <div className="star-ask">
      <Star size={16} aria-hidden="true" />
      <strong>互惠互利，求个 Star</strong>
      <a href={repoUrl} target="_blank" rel="noreferrer" aria-label="去点一个 Star">
        去点一个
        <ArrowUpRight size={14} aria-hidden="true" />
      </a>
      <p>
        仙人指路是 GitHub 上的开源项目，目前 Star 还不多。Star
        越多越容易被看到，你推荐的网站也能多一些曝光。不点也不影响审核。
      </p>
    </div>
  );
}

/** The dialog itself; components/SubmitHost.tsx loads it on first use. */
export default function Submit({ request }: { request: SubmitRequest }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<{ enabled: boolean; siteKey: string | null }>();
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const { prefill } = request;

  // Every request opens the dialog, also a second one without a prefill: the
  // text of an unfinished recommendation is kept.
  const [seen, setSeen] = useState<SubmitRequest>();
  if (seen !== request) {
    setSeen(request);
    setStatus({ kind: "idle" });
    setOpen(true);
  }
  useEffect(() => {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    track("action", "submit_open");
  }, [request]);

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
      if (response.ok) {
        setStatus({ kind: "done", issue: result.issue });
        track("action", "submit_done");
      } else {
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
            {promotion && (
              <p className="form-note">
                收录不收费。想让更多人看到它，可以了解
                <IntentLink href="/promote" onClick={() => dialog.current.close()}>
                  推广合作
                </IntentLink>
                。
              </p>
            )}
            <StarAsk />
            <button className="primary" onClick={() => dialog.current.close()}>
              完成
            </button>
          </div>
        ) : (
          <Form
            onSubmit={submit}
            // A prefilled open starts from fresh fields; a plain open keeps what was typed.
            key={prefill ? "prefill-" + prefill.id : "blank"}
          >
            <StarAsk />
            <p className="form-note">
              收录能正常打开、主要功能不付费也能试用的网站，详见
              <IntentLink href="/about#listing" onClick={() => dialog.current.close()}>
                收录标准
              </IntentLink>
              。推荐内容会公开在 GitHub，请勿填写联系方式等个人信息。
            </p>
            <Field label="网址">
              <input
                name="url"
                type="url"
                required
                placeholder="https://"
                maxLength={2048}
                defaultValue={prefill?.url}
              />
            </Field>
            <Field label="网站名称">
              <input name="name" required maxLength={40} defaultValue={prefill?.name} />
            </Field>
            <Field label="一句话简介" count>
              <textarea
                name="desc"
                required
                minLength={6}
                maxLength={200}
                rows={2}
                defaultValue={prefill?.desc}
              />
            </Field>
            <Field label="建议分类">
              <Select
                name="category"
                defaultValue={prefill?.category ?? "不确定"}
                options={categorySelect}
              />
            </Field>
            <Field label="补充说明" optional count>
              <textarea name="note" maxLength={500} rows={2} placeholder="是否免费、需不需要注册等" />
            </Field>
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
          </Form>
        )}
      </div>
    </dialog>
  );
}
