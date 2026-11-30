export interface ServiceStatus {
  id: string;
  name: string;
  provider: string;
  configured: boolean;
  envKeys: string[];
  description: string;
}

export function getServiceStatuses(): ServiceStatus[] {
  const hasDb = Boolean(process.env.DATABASE_URL?.trim());
  const hasAuthSecret = Boolean(process.env.BETTER_AUTH_SECRET?.trim());

  return [
    {
      id: "database",
      name: "PostgreSQL 数据库",
      provider: "Neon + Drizzle ORM",
      configured: hasDb,
      envKeys: ["DATABASE_URL"],
      description: hasDb
        ? "已连接 Neon Serverless Postgres，业务数据永久持久化。"
        : "当前使用服务端内存演示模式；配置 DATABASE_URL 后自动切换为持久存储。",
    },
    {
      id: "auth",
      name: "用户注册与权限",
      provider: "Better Auth",
      configured: hasDb && hasAuthSecret,
      envKeys: ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL"],
      description:
        hasDb && hasAuthSecret
          ? "邮箱密码认证与 Session 管理已就绪，国内 100% 直连。"
          : "配置 Neon 数据库与 BETTER_AUTH_SECRET 并建表后即可开启注册登录。",
    },
    {
      id: "ai",
      name: "AI 流式代理",
      provider: "OpenAI 兼容接口 (SSE)",
      configured: Boolean(process.env.AI_API_KEY?.trim()),
      envKeys: ["AI_API_KEY", "AI_BASE_URL", "AI_MODEL"],
      description: process.env.AI_API_KEY?.trim()
        ? `已接入上游模型：${process.env.AI_MODEL || "deepseek-chat"}`
        : "当前可体验内置服务端流式演示；填入 AI_API_KEY 立即对接真实大模型。",
    },
    {
      id: "storage",
      name: "文件与图片存储",
      provider: "UploadThing (2GB 免费)",
      configured: Boolean(process.env.UPLOADTHING_TOKEN?.trim()),
      envKeys: ["UPLOADTHING_TOKEN"],
      description: process.env.UPLOADTHING_TOKEN?.trim()
        ? "对象存储凭证已就绪。"
        : "后续接入图片/附件上传时在 Vercel 填入即可，无需绑卡。",
    },
    {
      id: "realtime",
      name: "实时通信",
      provider: "Ably (600万消息/月)",
      configured: Boolean(process.env.ABLY_API_KEY?.trim()),
      envKeys: ["ABLY_API_KEY"],
      description: process.env.ABLY_API_KEY?.trim()
        ? "WebSocket 实时通道凭证已就绪。"
        : "需要在线聊天或实时推送时填入 ABLY_API_KEY。",
    },
    {
      id: "queue",
      name: "缓存限流与定时任务",
      provider: "Upstash Redis + QStash",
      configured: Boolean(
        process.env.UPSTASH_REDIS_REST_URL?.trim() ||
          process.env.QSTASH_TOKEN?.trim()
      ),
      envKeys: ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "QSTASH_TOKEN"],
      description:
        process.env.UPSTASH_REDIS_REST_URL?.trim() ||
        process.env.QSTASH_TOKEN?.trim()
          ? "Upstash 服务凭证已配置。"
          : "需要防刷限流或定时调度任务时填入对应凭证。",
    },
  ];
}
