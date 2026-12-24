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
import type { SupabaseClient, User } from "@supabase/supabase-js";
import Link from "next/link";
import { Shield, X } from "lucide-react";
import { Field, Form, PasswordInput } from "./form";
import { track } from "@/utils/events";
import { friendlyError, getSupabase, mayHaveSession } from "@/utils/supabase";
import { assetPath } from "@/utils/assetPath";

export const defaultFavoriteLimit = 30;

type Profile = { plan: string; favorite_limit: number; is_admin: boolean };
type Mode = "signin" | "signup" | "forgot" | "recover" | "account";
type AuthState = {
  ready: boolean;
  user: User | null;
  profile: Profile | null;
  limit: number;
  client: SupabaseClient | null;
  openAccount: (mode?: Mode) => void;
};

const Context = createContext<AuthState>({
  ready: false,
  user: null,
  profile: null,
  limit: defaultFavoriteLimit,
  client: null,
  openAccount: () => {},
});
export const useAuth = () => useContext(Context);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loaded, setLoaded] = useState<{ uid: string; profile: Profile | null }>();
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("signin");
  const dialog = useRef<HTMLDialogElement>(null);

  const connect = useCallback(async () => {
    const supabase = await getSupabase();
    setClient(supabase);
    return supabase;
  }, []);

  useEffect(() => {
    let active = true;
    // Only load supabase-js up front when a session may exist.
    (mayHaveSession() ? getSupabase() : Promise.resolve(null))
      .then((supabase) => {
        if (!active) return;
        if (supabase) setClient(supabase);
        else setReady(true);
      })
      .catch(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setReady(true);
      if (event === "PASSWORD_RECOVERY") {
        setMode("recover");
        if (!dialog.current?.open) dialog.current?.showModal();
      }
    });
    return () => data.subscription.unsubscribe();
  }, [client]);

  const uid = user?.id;
  const profile = loaded && loaded.uid === uid ? loaded.profile : null;
  useEffect(() => {
    if (!client || !uid) return;
    let stale = false;
    client
      .from("profiles")
      .select("plan,favorite_limit,is_admin")
      .eq("id", uid)
      .maybeSingle()
      .then(({ data }) => {
        if (!stale) setLoaded({ uid, profile: data });
      });
    return () => {
      stale = true;
    };
  }, [client, uid]);

  const openAccount = useCallback(
    (next?: Mode) => {
      setMode(next ?? (uid ? "account" : "signin"));
      connect().catch(() => {});
      dialog.current?.showModal();
    },
    [connect, uid],
  );

  const value = useMemo(
    () => ({
      ready,
      user,
      profile,
      limit: profile?.favorite_limit ?? defaultFavoriteLimit,
      client,
      openAccount,
    }),
    [ready, user, profile, client, openAccount],
  );

  return (
    <Context.Provider value={value}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="account-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current.close();
        }}
      >
        <AccountPanel
          key={mode}
          mode={uid && mode !== "recover" ? "account" : mode}
          setMode={setMode}
          client={client}
          user={user}
          profile={profile}
          close={() => dialog.current?.close()}
        />
      </dialog>
    </Context.Provider>
  );
}

const titles: Record<Mode, string> = {
  signin: "登录",
  signup: "注册账号",
  forgot: "找回密码",
  recover: "设置新密码",
  account: "我的账号",
};

function AccountPanel({
  mode,
  setMode,
  client,
  user,
  profile,
  close,
}: {
  mode: Mode;
  setMode: (mode: Mode) => void;
  client: SupabaseClient | null;
  user: User | null;
  profile: Profile | null;
  close: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function run(task: (supabase: SupabaseClient) => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await task(client ?? (await getSupabase()));
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    run(async (supabase) => {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        close();
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: location.origin + assetPath("/") },
        });
        if (error) throw error;
        track("action", "signup");
        if (data.session) close();
        else setMessage("注册成功，请查收验证邮件后登录。");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: location.origin + assetPath("/"),
        });
        if (error) throw error;
        setMessage("如果该邮箱已注册，几分钟内会收到重置密码邮件。");
      } else if (mode === "recover") {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setMode("account");
      }
    });
  }

  return (
    <div className="dialog-body account">
      <div className="section-head">
        <h2 id="account-title">{titles[mode]}</h2>
        <button className="icon" aria-label="关闭" onClick={close}>
          <X />
        </button>
      </div>
      {mode === "account" ? (
        <>
          <dl className="account-info">
            <dt>邮箱</dt>
            <dd>{user?.email}</dd>
            <dt>套餐</dt>
            <dd>{profile?.plan === "pro" ? "高级版" : "免费版"}</dd>
            <dt>收藏上限</dt>
            <dd>{profile?.favorite_limit ?? defaultFavoriteLimit} 个网站</dd>
          </dl>
          <p className="form-note">收藏仅自己可见，登录后在任意设备同步。</p>
          {profile?.is_admin && (
            <Link href="/admin" className="form-link" onClick={close}>
              <Shield size={14} aria-hidden="true" />
              进入管理后台
            </Link>
          )}
          <div className="editor-foot">
            <span />
            <button onClick={() => setMode("recover")}>修改密码</button>
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                run(async (supabase) => {
                  await supabase.auth.signOut();
                  close();
                })
              }
            >
              退出登录
            </button>
          </div>
        </>
      ) : (
        <Form onSubmit={submit} key={mode}>
          {mode !== "recover" && (
            <Field label="邮箱">
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            </Field>
          )}
          {mode !== "forgot" && (
            <Field label={mode === "recover" ? "新密码" : "密码"}>
              <PasswordInput
                name="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={mode === "signin" ? 1 : 8}
                maxLength={72}
                placeholder={mode === "signin" ? "" : "至少 8 位"}
              />
            </Field>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="form-note" role="status">
              {message}
            </p>
          )}
          <button className="primary" type="submit" disabled={busy}>
            {busy ? "请稍候…" : mode === "forgot" ? "发送重置邮件" : titles[mode]}
          </button>
          <div className="form-links">
            {mode === "signin" && (
              <>
                <button type="button" onClick={() => setMode("signup")}>
                  没有账号？注册
                </button>
                <button type="button" onClick={() => setMode("forgot")}>
                  忘记密码
                </button>
              </>
            )}
            {(mode === "signup" || mode === "forgot") && (
              <button type="button" onClick={() => setMode("signin")}>
                已有账号？登录
              </button>
            )}
          </div>
        </Form>
      )}
    </div>
  );
}
