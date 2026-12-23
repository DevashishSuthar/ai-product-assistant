import { formatPrice } from '../utils/currency';
import type { ProductRow } from '../services/productSearch';

/** A size with this many units or fewer is reported as "low stock". */
export const LOW_STOCK_MAX = 3;

export type Availability = 'in_stock' | 'sold_out' | 'not_tracked';
export type SizeStatus = 'in_stock' | 'low_stock' | 'sold_out' | 'size_not_offered' | 'stock_not_tracked';

export const stockInfo = (stock: Record<string, number> | null | undefined) => {
  const s = stock ?? {};
  const sizes = Object.keys(s);
  const inStockSizes = sizes.filter(k => s[k] > 0);
  const availability: Availability = sizes.length === 0 ? 'not_tracked' : inStockSizes.length ? 'in_stock' : 'sold_out';
  return {
    availability,
    inStockSizes,
    lowStockSizes: inStockSizes.filter(k => s[k] <= LOW_STOCK_MAX),
    soldOutSizes: sizes.filter(k => !(s[k] > 0)),
  };
};

/** Status of one size, matched case-insensitively ("xl" finds "XL"). */
export const sizeStatus = (stock: Record<string, number> | null | undefined, size: string): SizeStatus => {
  const s = stock ?? {};
  if (Object.keys(s).length === 0) return 'stock_not_tracked';
  const key = Object.keys(s).find(k => k.trim().toUpperCase() === size.trim().toUpperCase());
  if (key === undefined) return 'size_not_offered';
  if (!(s[key] > 0)) return 'sold_out';
  return s[key] <= LOW_STOCK_MAX ? 'low_stock' : 'in_stock';
};

const DESCRIPTION_MAX = 280;

/** First ~280 chars at a word boundary, so tool results stay small but keep the pairing/care hints. */
export const shortDescription = (text: string | null | undefined): string | undefined => {
  const t = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return undefined;
  if (t.length <= DESCRIPTION_MAX) return t;
  const cut = t.slice(0, DESCRIPTION_MAX);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1))}…`;
};

/**
 * The product as the model sees it. Exact unit counts are left out on purpose (they invite
 * "only 4 left!" claims). A short description IS included: retrieval only covers the closest
 * matches, so products found by a tool (a bottom to pair with, a second tee) would otherwise reach
 * the model with no fit, styling or care notes.
 */
export const toToolProduct = (p: ProductRow) => {
  const info = stockInfo(p.sizeStock);
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    price: formatPrice(p.price),
    price_inr: p.price,
    color: p.color,
    fit: p.fit,
    material: p.material,
    description: shortDescription(p.description),
    availability: info.availability,
    in_stock_sizes: info.inStockSizes,
    low_stock_sizes: info.lowStockSizes,
    sold_out_sizes: info.soldOutSizes,
  };
};
