/**
 * Checks saved chat answers against the catalog.
 *
 *   npm run audit:logs -- products_export.json chat_logs_export.json
 *
 * Accepts the JSON exports from the admin panel / database ({ products: [...] } and
 * { chat_logs: [...] }) or plain arrays. Exits with code 1 when any issue is found, so it can gate a
 * deploy. Set STORE_SUPPORT_EMAIL / STORE_SUPPORT_WHATSAPP to the real contact details and
 * AUDIT_ALLOWED_AMOUNTS (comma separated, e.g. "1999,499") for amounts that come from policies.
 */
import { readFileSync } from 'node:fs';
import { auditReply, type CatalogProduct } from '../src/utils/replyAudit';

const [productsPath, logsPath] = process.argv.slice(2);
if (!productsPath || !logsPath) {
  console.error('Usage: npm run audit:logs -- <products.json> <chat_logs.json>');
  process.exit(2);
}

const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const asArray = (data: any, key: string): any[] => (Array.isArray(data) ? data : Array.isArray(data?.[key]) ? data[key] : []);
const parseMaybeJson = (v: unknown) => {
  if (typeof v !== 'string') return v ?? {};
  try { return JSON.parse(v); } catch { return {}; }
};

const catalog: CatalogProduct[] = asArray(readJson(productsPath), 'products').map(p => ({
  name: p.name,
  category: p.category,
  price: Number(p.price),
  fit: p.fit ?? null,
  color: p.color ?? null,
  material: p.material ?? null,
  description: p.description ?? null,
  sizeStock: parseMaybeJson(p.size_stock ?? p.sizeStock) as Record<string, number>,
  status: p.status ?? 'active',
}));

const logs = asArray(readJson(logsPath), 'chat_logs');
const allowedContacts = [
  process.env.STORE_SUPPORT_EMAIL || 'support@nexcart.com',
  process.env.STORE_SUPPORT_WHATSAPP || '+919876543210',
];
const extraAllowedAmounts = (process.env.AUDIT_ALLOWED_AMOUNTS || '')
  .split(',')
  .map(s => Number(s.trim()))
  .filter(Number.isFinite);

let total = 0;
logs.forEach((log, i) => {
  const reply = String(log.ai_response ?? log.aiResponse ?? '');
  const issues = auditReply(reply, catalog, { allowedContacts, extraAllowedAmounts });
  total += issues.length;
  const query = String(log.user_query ?? log.userQuery ?? '').slice(0, 80);
  console.log(`\n#${i + 1} "${query}" -> ${issues.length ? `${issues.length} issue(s)` : 'OK'}`);
  issues.forEach(x => console.log(`   [${x.type}] ${x.detail}\n      > ${x.line.slice(0, 140)}`));
});

console.log(`\n${logs.length} answer(s) checked against ${catalog.length} product(s): ${total} issue(s).`);
process.exit(total ? 1 : 0);
