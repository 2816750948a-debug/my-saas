import { FullstackWorkbench } from "@/components/fullstack-workbench";

export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-3 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-indigo-400">
            Zero-Cost Full-Stack Starter · Plan B
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
            免费动态全栈工作台
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Next.js 16 + Drizzle ORM + Neon Postgres + Better Auth + SSE 流式代理，开箱即部署。
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1">
            免绑卡
          </span>
          <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1">
            免备案直连就绪
          </span>
        </div>
      </header>

      <FullstackWorkbench />
    </main>
  );
}
