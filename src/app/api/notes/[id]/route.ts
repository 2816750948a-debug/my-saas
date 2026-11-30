import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { notes } from "@/db/schema";
import { deleteMemoryNote } from "@/lib/memory-notes";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id) {
    return Response.json({ error: "缺少条目 ID" }, { status: 400 });
  }

  const db = getDb();
  if (db) {
    try {
      await db.delete(notes).where(eq(notes.id, id));
      return Response.json({ deleted: true, id, mode: "postgres" });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes("does not exist") || message.includes("42P01")) {
        deleteMemoryNote(id);
        return Response.json({ deleted: true, id, mode: "memory-fallback" });
      }
      return Response.json({ error: `删除失败：${message}` }, { status: 500 });
    }
  }

  const deleted = deleteMemoryNote(id);
  return Response.json({ deleted, id, mode: "memory" });
}
