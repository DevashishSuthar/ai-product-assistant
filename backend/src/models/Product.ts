import { pgTable, text, integer, uuid, timestamp } from "drizzle-orm/pg-core";
import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  price: integer("price").notNull(),
  // pending -> indexed | failed; maintained by services/embedding.ts
  embeddingStatus: text("embedding_status").$type<"pending" | "indexed" | "failed">().default("pending").notNull(),
  embeddingError: text("embedding_error"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Product    = InferSelectModel<typeof products>;
export type NewProduct = InferInsertModel<typeof products>;