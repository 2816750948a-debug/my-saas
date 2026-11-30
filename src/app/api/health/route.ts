import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { getServiceStatuses } from "@/lib/env";

export async function GET() {
  await connection();

  const db = getDb();
  let dbPing: { ok: boolean; latencyMs?: number; error?: string } = {
    ok: false,
    error: "未配置 DATABASE_URL（当前使用内存演示模式）",
  };

  if (db) {
    const started = Date.now();
    try {
      await db.execute(sql`select 1`);
      dbPing = { ok: true, latencyMs: Date.now() - started };
    } catch (err) {
      dbPing = {
        ok: false,
        error: err instanceof Error ? err.message : "数据库连接失败",
      };
    }
  }

  return Response.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    runtime: {
      environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
      region: process.env.VERCEL_REGION || "local",
      nodeVersion: process.version,
    },
    dbPing,
    services: getServiceStatuses(),
  });
}
