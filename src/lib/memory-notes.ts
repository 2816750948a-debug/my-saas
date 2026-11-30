export interface DemoNote {
  id: string;
  content: string;
  tag: string;
  authorName: string;
  authorId: string | null;
  createdAt: string;
}

const globalForNotes = globalThis as unknown as {
  __demoNotes?: DemoNote[];
};

const seedNotes: DemoNote[] = [
  {
    id: "welcome-1",
    content: "全栈部署连通成功！这是一条来自 Next.js 后端 API 的动态数据。",
    tag: "deploy",
    authorName: "系统向导",
    authorId: null,
    createdAt: new Date().toISOString(),
  },
  {
    id: "welcome-2",
    content: "配置 Neon DATABASE_URL 并推送表结构后，这里的新增与删除会自动永久存入 PostgreSQL。",
    tag: "database",
    authorName: "系统向导",
    authorId: null,
    createdAt: new Date(Date.now() - 60_000).toISOString(),
  },
];

export function getMemoryNotes(): DemoNote[] {
  if (!globalForNotes.__demoNotes) {
    globalForNotes.__demoNotes = [...seedNotes];
  }
  return globalForNotes.__demoNotes;
}

export function addMemoryNote(note: DemoNote): DemoNote {
  const list = getMemoryNotes();
  list.unshift(note);
  if (list.length > 50) {
    list.pop();
  }
  return note;
}

export function deleteMemoryNote(id: string): boolean {
  const list = getMemoryNotes();
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return false;
  list.splice(idx, 1);
  return true;
}
