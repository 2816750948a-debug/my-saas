import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

async function handle(request: Request, method: "GET" | "POST") {
  const auth = getAuth();
  if (!auth) {
    return Response.json(
      {
        error: "认证服务尚未启用：请先在环境变量中配置 DATABASE_URL 和 BETTER_AUTH_SECRET，并执行 npm run db:push 同步数据表。",
      },
      { status: 503 }
    );
  }

  const handlers = toNextJsHandler(auth);
  return method === "GET" ? handlers.GET(request) : handlers.POST(request);
}

export async function GET(request: Request) {
  return handle(request, "GET");
}

export async function POST(request: Request) {
  return handle(request, "POST");
}
