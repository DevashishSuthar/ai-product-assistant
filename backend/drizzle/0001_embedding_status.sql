ALTER TABLE "products" ADD COLUMN "embedding_status" text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "embedding_error" text;--> statement-breakpoint
UPDATE "products" SET "embedding_status" = 'indexed' WHERE "id" IN (SELECT "product_id" FROM "product_embeddings");
