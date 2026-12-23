import { resolveProduct } from '../services/productSearch';
import { asString, isPlainObject } from './args';
import { sizeStatus, toToolProduct } from './format';
import type { AgentTool } from './types';

export const checkStockTool: AgentTool<{ product: string; size?: string }> = {
  name: 'check_stock',
  description:
    'Live stock and price for ONE product, optionally for one size. Use it when the customer asks whether something is available ' +
    'in a size, or when the stock in the Products section may be out of date. Pass the exact product name, its SKU or its id.',
  parameters: {
    type: 'object',
    properties: {
      product: { type: 'string', description: 'Exact product name (as in the Products section), SKU or id.' },
      size: { type: 'string', description: 'Size to check, e.g. "M" or "32". Omit to get every size.' },
    },
    required: ['product'],
    additionalProperties: false,
  },

  parse(raw) {
    if (!isPlainObject(raw)) return { error: 'Arguments must be a JSON object' };
    const product = asString(raw.product, 150);
    if (!product) return { error: '"product" is required: pass the product name, SKU or id' };
    return { args: { product, size: asString(raw.size, 12) } };
  },

  label: a => `Checking stock: ${a.product}${a.size ? ` (size ${a.size})` : ''}`,

  async run({ product, size }) {
    const hit = await resolveProduct(product);

    if (hit.kind === 'not_found') {
      return {
        summary: 'Product not found',
        data: { status: 'not_found', hint: 'No active product matches that name. Try search_products, or ask the customer which item they mean.' },
      };
    }
    if (hit.kind === 'ambiguous') {
      return {
        summary: 'Several products match',
        data: { status: 'ambiguous', candidates: hit.candidates.map(c => ({ name: c.name, category: c.category })), hint: 'Ask the customer which one they mean.' },
      };
    }

    const p = hit.product;
    const requested = size ? { size, status: sizeStatus(p.sizeStock, size) } : undefined;
    return {
      summary: requested ? `${p.name}: size ${size} ${requested.status.replace(/_/g, ' ')}` : `${p.name}: stock checked`,
      products: [p],
      data: { status: 'found', product: toToolProduct(p), ...(requested ? { requested_size: requested } : {}) },
    };
  },
};
