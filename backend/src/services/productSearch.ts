import { and, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../configs/db';
import logger from '../configs/logger';
import { products } from '../models/index';
import { isUuid } from '../utils/validation';
import { generateQueryEmbedding } from './embedding';

/** The product columns the agent tools need. Always read live from `products`, never from embedded text. */
export interface ProductRow {
  id: string;
  name: string;
  category: string;
  price: number;
  color: string | null;
  fit: string | null;
  material: string | null;
  sizeStock: Record<string, number>;
  /** Admin-written copy. Carries pairing, care and fit notes the model needs for follow-ups. */
  description?: string | null;
  /** Cosine similarity when the result was ranked by a text query. */
  score?: number | null;
}

export type SortOrder = 'relevance' | 'price_asc' | 'price_desc';

export interface ProductFilters {
  query?: string;
  category?: string;
  color?: string;
  /** Fit label such as "Oversized", "Boxy" or "Baggy". Matched against products.fit. */
  fit?: string;
  size?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: SortOrder;
  limit?: number;
}

// Same floor the plain RAG search uses; only applied when a text query is the ONLY criterion.
const QUERY_ONLY_MIN_SCORE = 0.3;

/** Escape LIKE wildcards so "100%" or "t_shirt" from the model match literally. */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, c => `\\${c}`);
const contains = (s: string) => `%${escapeLike(s)}%`;

/**
 * Structured product search: hard filters in SQL (category, colour, price, size in stock) with
 * optional semantic ranking inside the filtered set. If the embedding service is down the filters
 * still work and `rankedBySimilarity` is false, so the tool degrades instead of failing.
 */
export const searchProductsFiltered = async (f: ProductFilters) => {
  const limit = Math.min(Math.max(f.limit ?? 5, 1), 8);

  let vectorLiteral: string | null = null;
  if (f.query) {
    try {
      vectorLiteral = `[${(await generateQueryEmbedding(f.query)).join(',')}]`;
    } catch (err) {
      logger.warn({ err }, 'search_products: embedding unavailable, using filters only');
    }
  }
  const useVector = vectorLiteral !== null;

  const hasHardFilter =
    !!f.category || !!f.color || !!f.fit || !!f.size || f.minPrice !== undefined || f.maxPrice !== undefined || !!f.inStockOnly;

  const conds: SQL[] = [sql`p.status = 'active'`];
  if (f.category) conds.push(sql`p.category ILIKE ${contains(f.category)}`);
  if (f.color) conds.push(sql`p.color ILIKE ${contains(f.color)}`);
  if (f.fit) conds.push(sql`p.fit ILIKE ${contains(f.fit)}`);
  if (f.minPrice !== undefined) conds.push(sql`p.price >= ${f.minPrice}`);
  if (f.maxPrice !== undefined) conds.push(sql`p.price <= ${f.maxPrice}`);
  if (f.size) {
    conds.push(sql`EXISTS (
      SELECT 1 FROM jsonb_each_text(p.size_stock) s
      WHERE upper(trim(s.key)) = ${f.size.trim().toUpperCase()}
        AND CASE WHEN s.value ~ '^[0-9]+$' THEN s.value::int ELSE 0 END > 0
    )`);
  }
  if (f.inStockOnly) {
    conds.push(sql`EXISTS (
      SELECT 1 FROM jsonb_each_text(p.size_stock) s
      WHERE CASE WHEN s.value ~ '^[0-9]+$' THEN s.value::int ELSE 0 END > 0
    )`);
  }

  // Fully sold out (stock tracked, nothing left) sinks to the bottom instead of leading a price-ordered list.
  // Untracked stock ({}) is NOT treated as sold out.
  const soldOut = sql`(p.size_stock <> '{}'::jsonb AND NOT EXISTS (
    SELECT 1 FROM jsonb_each_text(p.size_stock) s
    WHERE CASE WHEN s.value ~ '^[0-9]+$' THEN s.value::int ELSE 0 END > 0
  ))`;

  const distance = useVector ? sql`(pe.embedding <=> ${vectorLiteral}::vector)` : null;
  if (useVector && !hasHardFilter) {
    conds.push(sql`pe.embedding IS NOT NULL AND (1 - ${distance}) >= ${QUERY_ONLY_MIN_SCORE}`);
  }

  const sort: SortOrder =
    f.sort === 'price_desc' ? 'price_desc' : f.sort === 'price_asc' ? 'price_asc' : useVector ? 'relevance' : 'price_asc';
  const orderBy =
    sort === 'relevance' && useVector
      ? sql`${distance} ASC NULLS LAST, p.name ASC`
      : sort === 'price_desc'
        ? sql`p.price DESC, p.name ASC`
        : sql`p.price ASC, p.name ASC`;

  const result = await db.execute(sql`
    SELECT
      p.id, p.name, p.category, p.price, p.color, p.fit, p.material, p.description,
      p.size_stock AS "sizeStock",
      ${useVector ? sql`ROUND((1 - ${distance})::numeric, 4)` : sql`NULL::numeric`} AS score,
      COUNT(*) OVER()::int AS total
    FROM products p
    ${useVector ? sql`LEFT JOIN product_embeddings pe ON pe.product_id = p.id` : sql``}
    WHERE ${sql.join(conds, sql` AND `)}
    ORDER BY ${soldOut} ASC, ${orderBy}
    LIMIT ${limit}
  `);

  const rows = result.rows as any[];
  const items: ProductRow[] = rows.map(r => ({
    id: String(r.id),
    name: String(r.name),
    category: String(r.category),
    price: Number(r.price),
    color: r.color ?? null,
    fit: r.fit ?? null,
    material: r.material ?? null,
    description: r.description ?? null,
    sizeStock: (r.sizeStock ?? {}) as Record<string, number>,
    score: r.score === null || r.score === undefined ? null : parseFloat(String(r.score)),
  }));

  return {
    items,
    total: rows.length ? Number(rows[0].total) : 0,
    rankedBySimilarity: useVector && sort === 'relevance',
    queryRequested: !!f.query,
  };
};

export type ResolvedProduct =
  | { kind: 'found'; product: ProductRow }
  | { kind: 'ambiguous'; candidates: ProductRow[] }
  | { kind: 'not_found' };

const toRow = (p: typeof products.$inferSelect): ProductRow => ({
  id: p.id,
  name: p.name,
  category: p.category,
  price: p.price,
  color: p.color,
  fit: p.fit,
  material: p.material,
  description: p.description,
  sizeStock: p.sizeStock ?? {},
});

/** Models love typographic dashes and doubled spaces; the catalog uses plain " - ". */
const normalizeRef = (s: string) =>
  s
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Finds ONE active product from whatever the model has: a UUID, a SKU, an exact name, part of a
 * name, or just the words of a name in any order. Several matches come back as `ambiguous`
 * so the model can ask the customer instead of guessing.
 */
export const resolveProduct = async (reference: string): Promise<ResolvedProduct> => {
  const ref = normalizeRef(reference);
  if (!ref) return { kind: 'not_found' };
  const active = eq(products.status, 'active');

  const pick = (rows: (typeof products.$inferSelect)[]): ResolvedProduct | null => {
    if (rows.length === 1) return { kind: 'found', product: toRow(rows[0]) };
    if (rows.length > 1) return { kind: 'ambiguous', candidates: rows.slice(0, 5).map(toRow) };
    return null;
  };

  if (isUuid(ref)) {
    const hit = pick(await db.select().from(products).where(and(active, eq(products.id, ref))).limit(1));
    if (hit) return hit;
  }

  const bySku = pick(
    await db.select().from(products).where(and(active, sql`lower(${products.sku}) = ${ref.toLowerCase()}`)).limit(2),
  );
  if (bySku) return bySku;

  const exact = pick(
    await db.select().from(products).where(and(active, sql`lower(${products.name}) = ${ref.toLowerCase()}`)).limit(5),
  );
  if (exact) return exact;

  const partial = pick(await db.select().from(products).where(and(active, ilike(products.name, contains(ref)))).limit(5));
  if (partial) return partial;

  const words = ref.split(' ').filter(w => w.length > 1 && w !== '-').slice(0, 6);
  if (words.length > 1) {
    const byWords = pick(
      await db
        .select()
        .from(products)
        .where(and(active, ...words.map(w => or(ilike(products.name, contains(w)), ilike(products.category, contains(w)))!)))
        .limit(5),
    );
    if (byWords) return byWords;
  }

  return { kind: 'not_found' };
};

// Category names are admin-editable; fetched fresh at most once a minute for the system prompt.
let categoryCache: { at: number; names: string[] } | null = null;
const CATEGORY_TTL_MS = 60_000;

export const getCategories = async (): Promise<string[]> => {
  if (categoryCache && Date.now() - categoryCache.at < CATEGORY_TTL_MS) return categoryCache.names;
  try {
    const rows = await db
      .selectDistinct({ category: products.category })
      .from(products)
      .where(eq(products.status, 'active'));
    const names = rows.map(r => r.category).sort((a, b) => a.localeCompare(b));
    categoryCache = { at: Date.now(), names };
    return names;
  } catch (err) {
    logger.warn({ err }, 'Could not load product categories for the agent prompt');
    return categoryCache?.names ?? [];
  }
};
