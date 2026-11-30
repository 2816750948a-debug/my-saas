import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "零成本全栈工作台 · Next.js + Vercel + Neon",
  description: "面向国内免备案直连的免费全栈 SaaS 启动模板：动态 CRUD、Better Auth、AI 流式代理与服务状态自检。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full bg-zinc-950 text-zinc-100 selection:bg-indigo-500/30 selection:text-indigo-200">
        {children}
      </body>
    </html>
  );
}
