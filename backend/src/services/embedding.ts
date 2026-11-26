import { eq } from "drizzle-orm";
import { Ollama } from "ollama";
import { db } from "../configs/db";
import { EMBEDDING_MODEL, OLLAMA_HOST } from "../configs/env";
import logger from "../configs/logger";
import { productEmbeddings, products } from "../models/index";

const ollama = new Ollama({ host: OLLAMA_HOST });

// Must match vector("embedding", { dimensions: N }) in models/ProductEmbedding.ts
export const EMBEDDING_DIMENSIONS = 768;

/**
 * Generates and returns the raw embedding vector for any text string.
 * Used both when indexing products and when searching at query time.
 */
export const generateQueryEmbedding = async (text: string): Promise<number[]> => {
  try {
    const response = await ollama.embeddings({
      model: EMBEDDING_MODEL,
      prompt: text,
    });
    if (response.embedding.length !== EMBEDDING_DIMENSIONS) {
      throw new Error(
        `Embedding model "${EMBEDDING_MODEL}" returned ${response.embedding.length} dimensions, ` +
        `but the database column expects ${EMBEDDING_DIMENSIONS}`
      );
    }
    return response.embedding;
  } catch (err) {
    logger.error(err, "Error generating embedding");
    throw err;
  }
};

export const buildProductContent = (product) =>
  `Product Name: ${product.name}
Description: ${product.description}
Category: ${product.category}
Price: ${product.price}`;

/**
 * Generates an embedding for a product and atomically replaces its row in product_embeddings.
 * The embedding is computed BEFORE touching the DB, so if Ollama is down the product keeps
 * its previous embedding instead of ending up with none.
 *
 * products.embedding_status is updated either way so the admin UI can show failures.
 */
export const generateEmbedding = async (product) => {
  try {
    const content = buildProductContent(product);
    const embedding = await generateQueryEmbedding(content);

    await db.transaction(async (tx) => {
      await tx.delete(productEmbeddings).where(eq(productEmbeddings.productId, product.id));
      await tx.insert(productEmbeddings).values({ productId: product.id, content, embedding });
      await tx
        .update(products)
        .set({ embeddingStatus: "indexed", embeddingError: null })
        .where(eq(products.id, product.id));
    });
    logger.debug(`Indexed product ${product.id} - ${product.name}`);
  } catch (err) {
    const message = (err instanceof Error ? err.message : String(err)).slice(0, 500);
    await db
      .update(products)
      .set({ embeddingStatus: "failed", embeddingError: message })
      .where(eq(products.id, product.id))
      .catch((e) => logger.error(e, `Could not record embedding failure for ${product.id}`));
    throw err;
  }
};

/**
 * Fire-and-forget indexing for request handlers: the HTTP response does not wait for Ollama.
 * Failures are stored on the product (status "failed") and retried by the admin Re-index action.
 */
export const indexProductInBackground = (product) => {
  generateEmbedding(product).catch((err) =>
    logger.error(err, `Background indexing failed for product ${product.id}`)
  );
};