import { desc, eq } from 'drizzle-orm';
import { db } from '../configs/db';
import { chatLogs } from '../models/index';
import type { NewChatLog } from '../models/ChatLogs';

export const getAllChatLogs = async () => {
  return db.select().from(chatLogs).orderBy(desc(chatLogs.createdAt));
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
