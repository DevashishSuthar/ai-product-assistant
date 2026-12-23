import { pgTable, text, uuid, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';

export const chatLogs = pgTable("chat_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionId: text("session_id").notNull(),
  userQuery: text("user_query").notNull(),
  aiResponse: text("ai_response").notNull(),
  messageCount: integer("message_count").default(1).notNull(),
  // Retrieval + tool calls behind this answer (see ChatTrace in services/ai.ts). Null for older rows.
  trace: jsonb("trace").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ChatLog    = InferSelectModel<typeof chatLogs>;
export type NewChatLog = InferInsertModel<typeof chatLogs>;