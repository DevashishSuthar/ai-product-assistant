import { desc, eq } from 'drizzle-orm';
import { db } from '../configs/db';
import { chatLogs } from '../models/index';
import type { NewChatLog } from '../models/ChatLogs';

// Unbounded SELECT * on a table that grows with every chat is a time bomb; always page it.
export const getAllChatLogs = async (limit = 100, offset = 0) => {
  return db
    .select()
    .from(chatLogs)
    .orderBy(desc(chatLogs.createdAt))
    .limit(limit)
    .offset(offset);
};

export const getChatLogById = async (id: string) => {
  const [log] = await db.select().from(chatLogs).where(eq(chatLogs.id, id));
  return log ?? null;
};

export const createChatLog = async (data: NewChatLog) => {
  const [log] = await db.insert(chatLogs).values(data).returning();
  return log;
};

export const deleteChatLog = async (id: string) => {
  const [log] = await db.delete(chatLogs).where(eq(chatLogs.id, id)).returning();
  return log ?? null;
};
