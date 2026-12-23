import { resolveProduct, type ProductRow } from '../services/productSearch';
import { asString, isPlainObject } from './args';
import { toToolProduct } from './format';
import type { AgentTool } from './types';

const MIN = 2;
const MAX = 4;

export const compareProductsTool: AgentTool<{ products: string[] }> = {
  name: 'compare_products',
  description:
    `Side-by-side live data for ${MIN} to ${MAX} products (price, colour, fit, material, sizes in stock). ` +
    'Use it when the customer asks to compare named products. One call is better than several check_stock calls.',
  parameters: {
    type: 'object',
    properties: {
      products: {
        type: 'array',
        items: { type: 'string' },
        minItems: MIN,
        maxItems: MAX,
        description: 'Exact product names, SKUs or ids.',
      },
    },
    required: ['products'],
    additionalProperties: false,
  },

  parse(raw) {
    if (!isPlainObject(raw) || !Array.isArray(raw.products)) return { error: '"products" must be an array of product names' };
    const refs = Array.from(new Set(raw.products.map(p => asString(p, 150)).filter((p): p is string => !!p)));
    if (refs.length < MIN) return { error: `Pass at least ${MIN} different products to compare` };
    if (refs.length > MAX) return { error: `Compare at most ${MAX} products at a time` };
    return { args: { products: refs } };
  },

  label: a => `Comparing: ${a.products.join(' vs ')}`,

  async run({ products }) {
    const resolved = await Promise.all(products.map(async ref => ({ ref, hit: await resolveProduct(ref) })));

    const found: ProductRow[] = [];
    const problems: { reference: string; status: string; candidates?: string[] }[] = [];
    for (const { ref, hit } of resolved) {
      if (hit.kind === 'found') found.push(hit.product);
      else if (hit.kind === 'ambiguous') problems.push({ reference: ref, status: 'ambiguous', candidates: hit.candidates.map(c => c.name) });
      else problems.push({ reference: ref, status: 'not_found' });
    }

    // The same product named twice ("tee" and its SKU) must not appear as two columns
    const unique = found.filter((p, i) => found.findIndex(o => o.id === p.id) === i);

    return {
      summary: problems.length ? `${unique.length} compared, ${problems.length} not found` : `${unique.length} products compared`,
      products: unique,
      data: {
        products: unique.map(toToolProduct),
        ...(problems.length ? { problems, hint: 'Tell the customer which products could not be found or were ambiguous.' } : {}),
      },
    };
  },
};
