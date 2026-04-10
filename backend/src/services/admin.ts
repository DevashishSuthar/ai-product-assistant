import { sql } from 'drizzle-orm';
import { db } from '../configs/db';
import { products, productEmbeddings } from '../models/index';
import { generateEmbedding } from './embedding';

/**
 * Returns aggregate stats used on the AI Overview screen:
 *  - total products in the catalog
 *  - how many have been indexed (have at least one embedding row)
 *  - how many are still pending
 *  - overall system health status
 */
export const getAdminStats = async () => {
  const [{ total }] = await db
    .select({ total: sql`COUNT(*)::int` })
    .from(products);

  const [{ indexed }] = await db
    .select({ indexed: sql`COUNT(DISTINCT ${productEmbeddings.productId})::int` })
    .from(productEmbeddings);

  const totalCount   = total   ?? 0;
  const indexedCount = indexed ?? 0;
  const pendingCount = totalCount - indexedCount;
  const indexedPercent = totalCount > 0 ? Math.round((indexedCount / totalCount) * 100) : 0;

  let status;
  if (totalCount === 0 || indexedPercent < 50) status = 'down';
  else if (indexedPercent < 80)                status = 'degraded';
  else                                          status = 'healthy';

  return {
    totalProducts:   totalCount,
    indexedProducts: indexedCount,
    pendingProducts: pendingCount,
    failedProducts:  0,            // no failure-tracking column yet
    indexedPercent,
    status,
  };
};

/**
 * Returns one row per product with its embedding status.
 * Used by the Embeddings tab table.
 */
export const getEmbeddingsList = async () => {
  const allProducts = await db
    .select({ id: products.id, name: products.name, category: products.category })
    .from(products);

  // One row per product — grab the content length of the latest embedding
  const contentRows = await db
    .select({
      productId:     productEmbeddings.productId,
      contentLength: sql`MAX(LENGTH(${productEmbeddings.content}))::int`,
    })
    .from(productEmbeddings)
    .groupBy(productEmbeddings.productId);

  const contentMap = new Map(contentRows.map(r => [r.productId, r.contentLength]));

  return allProducts.map(p => ({
    productId:     p.id,
    productName:   p.name     ?? '—',
    category:      p.category ?? '—',
    status:        contentMap.has(p.id) ? 'indexed' : 'pending',
    dimensions:    contentMap.has(p.id) ? 768 : null,   // nomic-embed-text = 768-d
    contentLength: contentMap.get(p.id) ?? null,
  }));
};

/**
 * Deletes all existing embeddings and regenerates them for every product.
 * Called by the Re-index button.
 */
export const reindexAll = async () => {
  const allProducts = await db.select().from(products);

  // Wipe existing embeddings to avoid duplicates
  await db.delete(productEmbeddings);

  let indexed = 0;
  let failed  = 0;
  console.log(`Re-indexing ${allProducts.length} products...`, allProducts);
  for (const product of allProducts) {
    try {
      console.log(`Indexing product ${product.id} - ${product.name}...`);
      await generateEmbedding(product);
      console.log(`Successfully indexed product ${product.id}`);
      indexed++;
    } catch (err) {
      console.error(`Failed to embed product ${product.id}:`, err);
      failed++;
    }
  }

  return { indexed, failed };
};
