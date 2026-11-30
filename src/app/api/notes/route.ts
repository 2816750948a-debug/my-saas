import { connection } from "next/server";
import { headers } from "next/headers";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { notes } from "@/db/schema";
import { getAuth } from "@/lib/auth";
import { addMemoryNote, getMemoryNotes } from "@/lib/memory-notes";

const createNoteSchema = z.object({
  content: z.string().trim().min(1, "内容不能为空").max(300, "最多输入 300 字"),
  tag: z.enum(["idea", "task", "deploy", "database"]).default("idea"),
  authorName: z.string().trim().max(30).optional(),
});

export async function GET() {
  await connection();
  const db = getDb();

  if (db) {
    try {
      const rows = await db
        .select()
        .from(notes)
        .orderBy(desc(notes.createdAt))
        .limit(50);

      return Response.json({
        mode: "postgres",
        needsMigration: false,
        notes: rows.map((row) => ({
          id: row.id,
          content: row.content,
          tag: row.tag,
          authorName: row.authorName,
          authorId: row.authorId,
          createdAt: row.createdAt.toISOString(),
        })),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const isMissingTable =
        message.includes("does not exist") || message.includes("42P01");

      return Response.json({
        mode: "memory-fallback",
        needsMigration: isMissingTable,
        warning: isMissingTable
          ? "已检测到 Neon 数据库，但尚未创建数据表。请在本地配置 .env.local 后运行 npm run db:push。"
          : `数据库查询异常（已回退演示模式）：${message}`,
        notes: getMemoryNotes(),
      });
    }
  }

  return Response.json({
    mode: "memory",
    needsMigration: false,
    notes: getMemoryNotes(),
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "请求体不是有效的 JSON" }, { status: 400 });
  }

  const parsed = createNoteSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "参数校验失败" },
      { status: 400 }
    );
  }

  let authorName = parsed.data.authorName || "访客";
  let authorId: string | null = null;

  const auth = getAuth();
  if (auth) {
    try {
      const session = await auth.api.getSession({
        headers: await headers(),
      });
      if (session?.user) {
        authorName = session.user.name || session.user.email;
        authorId = session.user.id;
      }
    } catch {
      // 未建表或无会话时保持访客身份
    }
  }

  const id = crypto.randomUUID();
  const db = getDb();

  if (db) {
    try {
      const [inserted] = await db
        .insert(notes)
        .values({
          id,
          content: parsed.data.content,
          tag: parsed.data.tag,
          authorName,
          authorId,
        })
        .returning();

      return Response.json(
        {
          mode: "postgres",
          note: {
            id: inserted.id,
            content: inserted.content,
            tag: inserted.tag,
            authorName: inserted.authorName,
            authorId: inserted.authorId,
            createdAt: inserted.createdAt.toISOString(),
          },
        },
        { status: 201 }
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes("does not exist") || message.includes("42P01")) {
        const created = addMemoryNote({
          id,
          content: parsed.data.content,
          tag: parsed.data.tag,
          authorName,
          authorId,
          createdAt: new Date().toISOString(),
        });
        return Response.json(
          {
            mode: "memory-fallback",
            warning: "数据库表尚未初始化，已临时写入内存，请运行 npm run db:push。",
            note: created,
          },
          { status: 201 }
        );
      }
      return Response.json({ error: `写入数据库失败：${message}` }, { status: 500 });
    }
  }

  const created = addMemoryNote({
    id,
    content: parsed.data.content,
    tag: parsed.data.tag,
    authorName,
    authorId,
    createdAt: new Date().toISOString(),
  });

  return Response.json({ mode: "memory", note: created }, { status: 201 });
}
