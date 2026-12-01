import { eq } from "drizzle-orm";
import { Ollama } from "ollama";
import { db } from "../configs/db";
import { EMBEDDING_MODEL, OLLAMA_HOST } from "../configs/env";
import logger from "../configs/logger";
import { policies, productEmbeddings, products } from "../models/index";
import { formatPrice } from "../utils/currency";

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

/**
 * Text that gets embedded AND shown to the LLM as context, so it must contain every fact the
 * chat should be able to answer from. Optional fields are skipped when empty.
 * Stock only changes through admin edits (which re-index the product), so it is safe to include here.
 */
export const buildProductContent = (product) => {
  const stock: Record<string, number> = product.sizeStock ?? {};
  const sizes = Object.keys(stock);
  const inStock = sizes.filter((s) => stock[s] > 0);
  const availability =
    sizes.length === 0 ? null : inStock.length ? `Sizes in stock: ${inStock.join(", ")}` : "Availability: sold out";

  return [
    `Product Name: ${product.name}`,
    `Category: ${product.category}`,
    product.color ? `Colour: ${product.color}` : null,
    product.fit ? `Fit: ${product.fit}` : null,
    product.material ? `Material: ${product.material}` : null,
    `Price: ${formatPrice(product.price)}`,
    availability,
    `Description: ${product.description}`,
  ]
    .filter(Boolean)
    .join("\n");
};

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

/**
 * Text that gets embedded for a policy. Title and summary are included so short, direct questions
 * ("return window?") match well. Shared by the seed script and the admin Policies tab so both
 * produce identical vectors for identical text.
 */
export const buildPolicyContent = (policy: { title: string; summary: string; content: string }) =>
  `${policy.title}\n${policy.summary}\n${policy.content}`;

/**
 * Embeds a policy and stores the vector on its own row, then marks it "indexed".
 * Same failure behaviour as generateEmbedding for products: the vector is computed BEFORE the
 * write, so if Ollama is down the policy keeps its previous vector, is marked "failed" with the
 * error, and the error is rethrown. updated_at is not touched: it tracks content edits only.
 */
export const generatePolicyEmbedding = async (policy: { id: string; title: string; summary: string; content: string }) => {
  try {
    const embedding = await generateQueryEmbedding(buildPolicyContent(policy));
    await db
      .update(policies)
      .set({ embedding, embeddingStatus: "indexed", embeddingError: null })
      .where(eq(policies.id, policy.id));
    logger.debug(`Indexed policy ${policy.id} - ${policy.title}`);
  } catch (err) {
    const message = (err instanceof Error ? err.message : String(err)).slice(0, 500);
    await db
      .update(policies)
      .set({ embeddingStatus: "failed", embeddingError: message })
      .where(eq(policies.id, policy.id))
      .catch((e) => logger.error(e, `Could not record embedding failure for policy ${policy.id}`));
    throw err;
  }
};