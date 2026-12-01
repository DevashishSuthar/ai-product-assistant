import { sql } from 'drizzle-orm';
import { db, pool } from '../configs/db';
import logger from '../configs/logger';
import { policies, products } from '../models';
import { EMBEDDING_DIMENSIONS, generateEmbedding, generatePolicyEmbedding } from './embedding';

export class ReindexInProgressError extends Error {
  constructor() {
    super('A re-index is already running');
  }
}

/**
 * Returns aggregate stats used on the AI Overview screen, based on products.embedding_status:
 *  - total products in the catalog
 *  - indexed / pending / failed counts
 *  - overall system health status
 */
export const getAdminStats = async () => {
  const [counts] = await db
    .select({
      total:   sql<number>`COUNT(*)::int`,
      indexed: sql<number>`COUNT(*) FILTER (WHERE ${products.embeddingStatus} = 'indexed')::int`,
      pending: sql<number>`COUNT(*) FILTER (WHERE ${products.embeddingStatus} = 'pending')::int`,
      failed:  sql<number>`COUNT(*) FILTER (WHERE ${products.embeddingStatus} = 'failed')::int`,
    })
    .from(products);

  const totalCount = counts?.total ?? 0;
  const indexedCount = counts?.indexed ?? 0;
  const indexedPercent = totalCount > 0 ? Math.round((indexedCount / totalCount) * 100) : 0;

  let status;
  if (totalCount === 0 || indexedPercent < 50) status = 'down';
  else if (indexedPercent < 80)                status = 'degraded';
  else                                          status = 'healthy';

  return {
    totalProducts:   totalCount,
    indexedProducts: indexedCount,
    pendingProducts: counts?.pending ?? 0,
    failedProducts:  counts?.failed ?? 0,
    indexedPercent,
    status,
  };
};

/**
 * Returns one row per product with its embedding status.
 * Used by the Embeddings tab table.
 */
export const getEmbeddingsList = async () => {
  const rows = await db
    .select({
      id:             products.id,
      name:           products.name,
      category:       products.category,
      status:         products.embeddingStatus,
      error:          products.embeddingError,
      contentLength:  sql<number | null>`(SELECT MAX(LENGTH(pe.content))::int FROM product_embeddings pe WHERE pe.product_id = "products"."id")`,
    })
    .from(products);

  return rows.map(p => ({
    productId:     p.id,
    productName:   p.name     ?? '—',
    category:      p.category ?? '—',
    status:        p.status,
    error:         p.error,
    dimensions:    p.contentLength != null ? EMBEDDING_DIMENSIONS : null,
    contentLength: p.contentLength ?? null,
  }));
};

// Arbitrary constant identifying the re-index lock in pg_advisory_lock
const REINDEX_LOCK_KEY = 727401;

/**
 * Regenerates embeddings for every product and every store policy. Called by the Re-index button.
 *
 * Each embedding is replaced on its own (the new vector is computed first, then written), so a
 * failure only affects that one product or policy and is recorded on its row.
 *
 * The "already running" guard is a Postgres advisory lock held on a dedicated connection,
 * so it holds across multiple API instances and is released automatically if the process dies.
 */
export const reindexAll = async () => {
  const lockClient = await pool.connect();
  try {
    const { rows } = await lockClient.query('SELECT pg_try_advisory_lock($1) AS locked', [REINDEX_LOCK_KEY]);
    if (!rows[0].locked) throw new ReindexInProgressError();

    try {
      const allProducts = await db.select().from(products);
      const allPolicies = await db
        .select({ id: policies.id, title: policies.title, summary: policies.summary, content: policies.content })
        .from(policies);

      const result = {
        products: { indexed: 0, failed: 0 },
        policies: { indexed: 0, failed: 0 },
      };

      logger.info(`Re-indexing ${allProducts.length} products and ${allPolicies.length} policies...`);
      for (const product of allProducts) {
        try {
          await generateEmbedding(product);
          result.products.indexed++;
        } catch (err) {
          logger.error(err, `Failed to embed product ${product.id}`);
          result.products.failed++;
        }
      }
      for (const policy of allPolicies) {
        try {
          await generatePolicyEmbedding(policy);
          result.policies.indexed++;
        } catch (err) {
          logger.error(err, `Failed to embed policy ${policy.id}`);
          result.policies.failed++;
        }
      }

      const indexed = result.products.indexed + result.policies.indexed;
      const failed = result.products.failed + result.policies.failed;
      logger.info(`Reindexing complete. Indexed: ${indexed}, Failed: ${failed}`);
      // indexed/failed are the totals (what the AI Index tab shows); the breakdown is for the Policies tab
      return { indexed, failed, ...result };
    } finally {
      await lockClient.query('SELECT pg_advisory_unlock($1)', [REINDEX_LOCK_KEY]).catch(() => {});
    }
  } finally {
    lockClient.release();
  }
};