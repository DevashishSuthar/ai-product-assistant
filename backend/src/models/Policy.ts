import { pgTable, text, uuid, vector, index, timestamp } from "drizzle-orm/pg-core";
import type { InferSelectModel, InferInsertModel } from "drizzle-orm";

/**
 * Store policies (returns, shipping, sizing, ...). One row per policy, embedded as a single chunk:
 * each policy is short enough that splitting it would only lose context.
 * Seeded from scripts/streetwear_policies.json by `pnpm seed:policies` (idempotent, keyed on slug),
 * and managed from the admin Policies tab. Re-running the seed overwrites admin edits to seeded slugs.
 */
export const policies = pgTable("policies", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  content: text("content").notNull(),
  // "draft" policies are never retrieved by the chat
  status: text("status").$type<"active" | "draft">().default("active").notNull(),
  // Must match EMBEDDING_DIMENSIONS in services/embedding.ts. Null until indexed.
  embedding: vector("embedding", { dimensions: 768 }),
  // pending -> indexed | failed; maintained by services/embedding.ts (same lifecycle as products)
  embeddingStatus: text("embedding_status").$type<"pending" | "indexed" | "failed">().default("pending").notNull(),
  embeddingError: text("embedding_error"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  policyEmbeddingIndex: index("policies_embedding_idx").using(
    "hnsw", table.embedding.op("vector_cosine_ops")
  ),
}));

export type Policy = InferSelectModel<typeof policies>;
export type NewPolicy = InferInsertModel<typeof policies>;