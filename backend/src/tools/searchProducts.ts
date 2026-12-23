import { formatPrice } from '../utils/currency';
import { getCategories, searchProductsFiltered, type ProductFilters, type SortOrder } from '../services/productSearch';
import { asBool, asInt, asString, isPlainObject } from './args';
import { toToolProduct } from './format';
import type { AgentTool } from './types';

const SORTS: SortOrder[] = ['relevance', 'price_asc', 'price_desc'];

export const searchProductsTool: AgentTool<ProductFilters> = {
  name: 'search_products',
  description:
    'Find products with hard filters: category, colour, fit, size that is IN STOCK, and a price range, optionally ranked by a text description. ' +
    'Use it to browse a category ("any bottom wear?"), to find more or other options, to find pieces that pair with an item (one call per category), ' +
    'and for requests like "hoodies under ₹3,000", "black jackets in L", "oversized tees" (category + fit) or "cheapest cargo pants". ' +
    'Results are live catalog data; sold-out products are listed last and marked sold_out.',
  parameters: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'What the customer is looking for in words (item type, style, occasion). Omit if only filters matter.' },
      category: { type: 'string', description: 'A category name exactly as listed in the system prompt.' },
      color: { type: 'string', description: 'Colour, e.g. "Black" or "Olive".' },
      fit: { type: 'string', description: 'Fit exactly as in the catalog, e.g. "Oversized", "Boxy", "Baggy", "Relaxed", "Straight", "Regular".' },
      size: { type: 'string', description: 'Size label the customer needs, e.g. "M", "XL", "32". Only products with that size in stock are returned.' },
      min_price: { type: 'integer', description: 'Minimum price in rupees, inclusive.' },
      max_price: { type: 'integer', description: 'Maximum price in rupees, inclusive. For "under ₹3,000" send 2999.' },
      in_stock_only: { type: 'boolean', description: 'Only products with at least one size in stock.' },
      sort: { type: 'string', enum: SORTS, description: 'Default: relevance when query is given, otherwise price_asc.' },
      limit: { type: 'integer', description: 'How many products to return, 1 to 8. Default 5.' },
    },
    additionalProperties: false,
  },

  parse(raw) {
    if (!isPlainObject(raw)) return { error: 'Arguments must be a JSON object' };
    const minPrice = asInt(raw.min_price);
    const maxPrice = asInt(raw.max_price);
    if ((minPrice !== undefined && minPrice < 0) || (maxPrice !== undefined && maxPrice < 0)) {
      return { error: 'min_price and max_price must be non-negative rupee amounts' };
    }
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      return { error: 'min_price cannot be greater than max_price' };
    }
    const sort = asString(raw.sort, 20) as SortOrder | undefined;
    return {
      args: {
        query: asString(raw.query, 200),
        category: asString(raw.category),
        color: asString(raw.color, 50),
        fit: asString(raw.fit, 40),
        size: asString(raw.size, 12),
        minPrice,
        maxPrice,
        inStockOnly: asBool(raw.in_stock_only),
        sort: sort && SORTS.includes(sort) ? sort : undefined,
        limit: asInt(raw.limit),
      },
    };
  },

  label(a) {
    const parts = [
      a.query,
      a.category,
      a.color,
      a.fit,
      a.size && `size ${a.size}`,
      a.maxPrice !== undefined && `under ${formatPrice(a.maxPrice)}`,
      a.minPrice !== undefined && `from ${formatPrice(a.minPrice)}`,
    ].filter(Boolean);
    return parts.length ? `Searching products: ${parts.join(' · ')}` : 'Searching products';
  },

  async run(a) {
    const res = await searchProductsFiltered(a);
    if (res.items.length === 0) {
      return {
        summary: 'No matching products',
        data: {
          total_matches: 0,
          products: [],
          note: 'No active product matches these filters. Relax a filter (size, colour or price) or check the category name.',
          available_categories: await getCategories(),
        },
      };
    }
    return {
      summary: `${res.total} product${res.total === 1 ? '' : 's'} found`,
      products: res.items,
      data: {
        total_matches: res.total,
        returned: res.items.length,
        products: res.items.map(toToolProduct),
        ...(res.queryRequested && !res.rankedBySimilarity
          ? { note: 'Text ranking was unavailable, so results are ordered by price.' }
          : {}),
      },
    };
  },
};
