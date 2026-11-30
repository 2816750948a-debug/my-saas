"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  CheckCircle2,
  Clock,
  Database,
  Globe,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { ServiceStatus } from "@/lib/env";

interface HealthPayload {
  status: string;
  timestamp: string;
  runtime: {
    environment: string;
    region: string;
    nodeVersion: string;
  };
  dbPing: {
    ok: boolean;
    latencyMs?: number;
    error?: string;
  };
  services: ServiceStatus[];
}

interface NoteItem {
  id: string;
  content: string;
  tag: string;
  authorName: string;
  authorId: string | null;
  createdAt: string;
}

const TAG_META: Record<string, { label: string; className: string }> = {
  idea: { label: "想法", className: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30" },
  task: { label: "任务", className: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  deploy: { label: "部署", className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  database: { label: "数据库", className: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
};

export function FullstackWorkbench() {
  // 健康检查与环境状态
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  // 动态便签 CRUD
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [notesMode, setNotesMode] = useState<string>("loading");
  const [notesWarning, setNotesWarning] = useState<string | null>(null);
  const [noteContent, setNoteContent] = useState("");
  const [noteTag, setNoteTag] = useState("idea");
  const [noteAuthor, setNoteAuthor] = useState("");
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  // Better Auth 认证状态
  const { data: sessionData, isPending: sessionLoading } = authClient.useSession();
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // AI 流式代理测试
  const [aiPrompt, setAiPrompt] = useState("简述 Next.js + Neon + Vercel 方案的 3 个优势");
  const [aiOutput, setAiOutput] = useState("");
  const [aiMode, setAiMode] = useState<string | null>(null);
  const [aiStreaming, setAiStreaming] = useState(false);

  const loadHealth = useCallback(async (withSpinner = true) => {
    if (withSpinner) setHealthLoading(true);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (res.ok) {
        const data: HealthPayload = await res.json();
        setHealth(data);
      }
    } finally {
      setHealthLoading(false);
    }
  }, []);

  const loadNotes = useCallback(async () => {
    try {
      const res = await fetch("/api/notes", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || []);
        setNotesMode(data.mode || "memory");
        setNotesWarning(data.warning || null);
      }
    } catch {
      setNoteError("无法加载动态数据列表");
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const [healthRes, notesRes] = await Promise.all([
          fetch("/api/health", { cache: "no-store" }),
          fetch("/api/notes", { cache: "no-store" }),
        ]);
        if (!active) return;
        if (healthRes.ok) {
          setHealth(await healthRes.json());
        }
        if (notesRes.ok) {
          const data = await notesRes.json();
          setNotes(data.notes || []);
          setNotesMode(data.mode || "memory");
          setNotesWarning(data.warning || null);
        }
      } catch {
        if (active) setNoteError("无法加载动态数据列表");
      } finally {
        if (active) setHealthLoading(false);
      }
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateNote(e: FormEvent) {
    e.preventDefault();
    if (!noteContent.trim() || noteSubmitting) return;
    setNoteSubmitting(true);
    setNoteError(null);

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: noteContent.trim(),
          tag: noteTag,
          authorName: noteAuthor.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNoteError(data.error || "提交失败");
        return;
      }
      setNotes((prev) => [data.note, ...prev]);
      setNotesMode(data.mode || notesMode);
      if (data.warning) setNotesWarning(data.warning);
      setNoteContent("");
    } catch {
      setNoteError("网络异常，请稍后重试");
    } finally {
      setNoteSubmitting(false);
    }
  }

  async function handleDeleteNote(id: string) {
    setNotes((prev) => prev.filter((item) => item.id !== id));
    await fetch(`/api/notes/${encodeURIComponent(id)}`, { method: "DELETE" });
  }

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMessage(null);
    try {
      if (authMode === "register") {
        const result = await authClient.signUp.email({
          email: authEmail.trim(),
          password: authPassword,
          name: authName.trim() || authEmail.split("@")[0] || "新用户",
        });
        if (result.error) {
          setAuthMessage({
            type: "err",
            text: result.error.message || "注册失败（请确认已配置数据库并执行 db:push）",
          });
        } else {
          setAuthMessage({ type: "ok", text: "注册并登录成功！" });
          setAuthPassword("");
        }
      } else {
        const result = await authClient.signIn.email({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (result.error) {
          setAuthMessage({
            type: "err",
            text: result.error.message || "登录失败，请检查账号密码",
          });
        } else {
          setAuthMessage({ type: "ok", text: "登录成功！" });
          setAuthPassword("");
        }
      }
    } catch (err) {
      setAuthMessage({
        type: "err",
        text: err instanceof Error ? err.message : "认证请求失败",
      });
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    await authClient.signOut();
    setAuthMessage({ type: "ok", text: "已安全退出登录" });
  }

  async function handleAiStream(e: FormEvent) {
    e.preventDefault();
    if (!aiPrompt.trim() || aiStreaming) return;
    setAiStreaming(true);
    setAiOutput("");
    setAiMode(null);

    try {
      const res = await fetch("/api/ai/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt.trim() }),
      });

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}));
        setAiOutput(`请求失败：${errData.error || res.statusText}`);
        return;
      }

      setAiMode(res.headers.get("X-AI-Mode"));
      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setAiOutput((prev) => prev + decoder.decode(value, { stream: true }));
      }
    } catch {
      setAiOutput("流式连接中断，请稍后重试。");
    } finally {
      setAiStreaming(false);
    }
  }

  const authServiceReady = Boolean(
    health?.services.find((s) => s.id === "auth")?.configured
  );

  return (
    <div className="space-y-8">
      {/* 顶部运行时实时信息条 */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              动态后端在线
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <Globe className="h-3.5 w-3.5 text-zinc-500" />
              环境：{health?.runtime.environment ?? "检测中..."} / 节点：{health?.runtime.region ?? "..."}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <Database className="h-3.5 w-3.5 text-zinc-500" />
              {health?.dbPing.ok
                ? `Neon Postgres 已连接 (${health.dbPing.latencyMs}ms)`
                : "内存演示模式（未配置 DATABASE_URL）"}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <Clock className="h-3.5 w-3.5 text-zinc-500" />
              服务端时间：
              {health
                ? new Date(health.timestamp).toLocaleString("zh-CN", { hour12: false })
                : "..."}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              void loadHealth();
              void loadNotes();
            }}
            disabled={healthLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${healthLoading ? "animate-spin" : ""}`} />
            刷新状态
          </button>
        </div>

        {/* 6 大免费服务接入矩阵 */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(health?.services ?? []).map((svc) => (
            <div
              key={svc.id}
              className="rounded-xl border border-zinc-800/90 bg-zinc-950/70 p-3.5 transition hover:border-zinc-700"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-medium text-zinc-100">{svc.name}</div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    svc.configured
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  {svc.configured ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" /> 已接入
                    </>
                  ) : (
                    "待配置"
                  )}
                </span>
              </div>
              <div className="mt-1 text-xs text-indigo-300/90">{svc.provider}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                {svc.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 主交互区：左列 CRUD 便签板，右列 认证 + AI 流式代理 */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 动态数据 CRUD 演示 */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-400" />
              <h2 className="text-base font-semibold text-zinc-100">
                动态全栈数据板（API + CRUD）
              </h2>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs ${
                notesMode === "postgres"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              {notesMode === "postgres"
                ? "Neon PostgreSQL 持久模式"
                : "内存演示模式（刷新服务后重置）"}
            </span>
          </div>

          {notesWarning && (
            <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {notesWarning}
            </div>
          )}

          <form onSubmit={handleCreateNote} className="mt-4 space-y-3">
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="输入任意内容测试后端 API 写入与实时返回（例如：公网访问测试成功！）..."
              rows={2}
              maxLength={300}
              className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={noteTag}
                  onChange={(e) => setNoteTag(e.target.value)}
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="idea">标签：想法</option>
                  <option value="task">标签：任务</option>
                  <option value="deploy">标签：部署</option>
                  <option value="database">标签：数据库</option>
                </select>
                {!sessionData?.user && (
                  <input
                    type="text"
                    value={noteAuthor}
                    onChange={(e) => setNoteAuthor(e.target.value)}
                    placeholder="署名（可选）"
                    maxLength={20}
                    className="w-32 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                )}
              </div>

              <button
                type="submit"
                disabled={noteSubmitting || !noteContent.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                {noteSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                提交到服务端
              </button>
            </div>
            {noteError && <p className="text-xs text-rose-400">{noteError}</p>}
          </form>

          <div className="mt-5 space-y-2.5">
            {notes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-500">
                暂无记录，在上方添加第一条动态数据吧
              </div>
            ) : (
              notes.map((item) => {
                const tagInfo = TAG_META[item.tag] || TAG_META.idea;
                return (
                  <div
                    key={item.id}
                    className="group flex items-start justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5 transition hover:border-zinc-700"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm leading-relaxed text-zinc-200">
                        {item.content}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${tagInfo.className}`}
                        >
                          {tagInfo.label}
                        </span>
                        <span>{item.authorName}</span>
                        <span>·</span>
                        <span>
                          {new Date(item.createdAt).toLocaleString("zh-CN", {
                            hour12: false,
                          })}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteNote(item.id)}
                      aria-label="删除条目"
                      className="rounded-lg p-1.5 text-zinc-500 opacity-70 transition hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* 右侧栏：Better Auth + AI 流式测试 */}
        <div className="space-y-6 lg:col-span-5">
          {/* 用户认证模块 */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-semibold text-zinc-100">
                  用户注册与登录（Better Auth）
                </h2>
              </div>
            </div>

            {sessionLoading ? (
              <div className="mt-4 flex items-center gap-2 text-xs text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin" /> 正在检查登录状态...
              </div>
            ) : sessionData?.user ? (
              <div className="mt-4 space-y-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                <div className="text-sm font-medium text-zinc-100">
                  欢迎回来，{sessionData.user.name}
                </div>
                <div className="text-xs text-zinc-400">{sessionData.user.email}</div>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  <LogOut className="h-3.5 w-3.5" /> 退出登录
                </button>
              </div>
            ) : (
              <div className="mt-4">
                {!authServiceReady && (
                  <div className="mb-3 rounded-lg border border-zinc-800 bg-zinc-950/80 p-3 text-xs leading-relaxed text-zinc-400">
                    在 Vercel 填入 <code className="text-indigo-300">DATABASE_URL</code> 与{" "}
                    <code className="text-indigo-300">BETTER_AUTH_SECRET</code>{" "}
                    并推送表结构后，这里即可完成真实注册与登录。
                  </div>
                )}

                <div className="mb-3 flex rounded-lg border border-zinc-800 bg-zinc-950 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setAuthMode("register")}
                    className={`flex-1 rounded-md py-1.5 font-medium transition ${
                      authMode === "register"
                        ? "bg-zinc-800 text-zinc-100"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    注册账号
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode("login")}
                    className={`flex-1 rounded-md py-1.5 font-medium transition ${
                      authMode === "login"
                        ? "bg-zinc-800 text-zinc-100"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    登录
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit} className="space-y-2.5">
                  {authMode === "register" && (
                    <input
                      type="text"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="昵称"
                      required
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
                    />
                  )}
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="邮箱地址"
                    required
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="密码（至少 6 位）"
                    minLength={6}
                    required
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {authBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : authMode === "register" ? (
                      <UserPlus className="h-3.5 w-3.5" />
                    ) : (
                      <LogIn className="h-3.5 w-3.5" />
                    )}
                    {authMode === "register" ? "注册并登录" : "立即登录"}
                  </button>
                </form>

                {authMessage && (
                  <p
                    className={`mt-2.5 text-xs ${
                      authMessage.type === "ok" ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {authMessage.text}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* AI 流式接口代理测试 */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-violet-400" />
                <h2 className="text-base font-semibold text-zinc-100">
                  AI 流式代理测试（SSE）
                </h2>
              </div>
              {aiMode && (
                <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[11px] text-violet-300">
                  {aiMode === "live" ? "真实大模型" : "流式演示"}
                </span>
              )}
            </div>

            <form onSubmit={handleAiStream} className="mt-4 flex gap-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="输入一句话测试流式响应..."
                className="min-w-0 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={aiStreaming || !aiPrompt.trim()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-500 disabled:opacity-50"
              >
                {aiStreaming ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                发送
              </button>
            </form>

            <div className="mt-3 min-h-28 whitespace-pre-wrap rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5 text-xs leading-relaxed text-zinc-300">
              {aiOutput || "点击「发送」测试 Next.js 服务端实时流式推送（无需密钥即可体验演示流）。"}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
