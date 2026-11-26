import { sql } from 'drizzle-orm';
import { db, pool } from '../configs/db';
import logger from '../configs/logger';
import { products } from '../models/index';
import { EMBEDDING_DIMENSIONS, generateEmbedding } from './embedding';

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
 * Regenerates embeddings for every product. Called by the Re-index button.
 *
 * Each product's embedding is replaced atomically (new vector is computed first, then the
 * old row swapped), so a failure only affects that product.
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

      let indexed = 0;
      let failed  = 0;
      logger.info(`Re-indexing ${allProducts.length} products...`);
      for (const product of allProducts) {
        try {
          await generateEmbedding(product);
          indexed++;
        } catch (err) {
          logger.error(err, `Failed to embed product ${product.id}`);
          failed++;
        }
      }

      logger.info(`Reindexing complete. Indexed: ${indexed}, Failed: ${failed}`);
      return { indexed, failed };
    } finally {
      await lockClient.query('SELECT pg_advisory_unlock($1)', [REINDEX_LOCK_KEY]).catch(() => {});
    }
  } finally {
    lockClient.release();
  }
};
