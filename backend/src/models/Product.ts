import { pgTable, text, integer, uuid, timestamp, jsonb } from "drizzle-orm/pg-core";
import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  price: integer("price").notNull(),
  sku: text("sku").notNull().unique(),
  // Garment details the chat needs to answer size / colour / fit / stock questions accurately
  color: text("color"),
  fit: text("fit"),
  material: text("material"),
  // Stock per size, e.g. {"S": 12, "M": 0, "L": 5}. {} = stock not tracked for this product.
  sizeStock: jsonb("size_stock").$type<Record<string, number>>().default({}).notNull(),
  // Ordered image ids, first = main image. Files live in the image store (services/imageStorage.ts);
  // the API turns each id into { id, url, thumbUrl }. Never embedded and never sent to the LLM.
  images: jsonb("images").$type<string[]>().default([]).notNull(),
  // "draft" products are hidden from the storefront list and never retrieved by the chat
  status: text("status").$type<"active" | "draft">().default("active").notNull(),
  // pending -> indexed | failed; maintained by services/embedding.ts
  embeddingStatus: text("embedding_status").$type<"pending" | "indexed" | "failed">().default("pending").notNull(),
  embeddingError: text("embedding_error"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Product    = InferSelectModel<typeof products>;
export type NewProduct = InferInsertModel<typeof products>;