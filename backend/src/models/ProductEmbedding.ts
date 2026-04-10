import { pgTable, text, uuid, vector, index, timestamp } from "drizzle-orm/pg-core";
import { products } from "./Product";

export const productEmbeddings = pgTable("product_embeddings", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id").notNull().references(() => products.id, {
    onDelete: "cascade"
  }),
  content: text("content").notNull(),
  // embedding: vector("embedding", { dimensions: 1536 }), // openai 
  embedding: vector("embedding", { dimensions: 768 }), // ollama
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  embeddingIndex: index("embedding_idx").using(
    "hnsw", table.embedding.op("vector_cosine_ops")
  )
}));