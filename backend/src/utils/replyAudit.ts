/**
 * Offline checks that compare an assistant reply with the catalog. Pure functions, no database and
 * no LLM, so they run on exported chat logs (npm run audit:logs) and inside tests.
 *
 * It is a safety net, not a proof: it catches the mistakes we have actually seen (invented prices,
 * invented contact details, "we don't have X" when X exists, wrong fit, sold-out sizes, details the
 * catalog never states). A clean report does not mean the reply is perfect.
 */

export interface CatalogProduct {
  name: string;
  category: string;
  price: number;
  fit?: string | null;
  color?: string | null;
  material?: string | null;
  description?: string | null;
  sizeStock: Record<string, number>;
  status?: string | null;
}

export type AuditIssueType =
  | 'unknown_price'
  | 'unknown_contact'
  | 'false_unavailable'
  | 'fit_mismatch'
  | 'size_not_in_stock'
  | 'unsupported_descriptor';

export interface AuditIssue {
  type: AuditIssueType;
  detail: string;
  /** The line of the reply that triggered it. */
  line: string;
}

export interface AuditOptions {
  /** Emails and phone numbers the assistant may give out. */
  allowedContacts?: string[];
  /** Extra rupee amounts that are fine (e.g. a free-shipping threshold from the policies). */
  extraAllowedAmounts?: number[];
}

/** Lower-case, plain dashes and apostrophes, no markdown emphasis, single spaces. */
export const normalizeText = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Words people use for the same kind of product. */
const TYPE_ALIASES: string[][] = [
  ['tee', 't-shirt', 'tshirt', 't shirt'],
  ['hoodie', 'sweatshirt'],
  ['denim', 'jeans'],
  ['pants', 'cargo', 'trousers'],
  ['jacket'],
  ['shorts'],
  ['cap', 'beanie'],
];

const NEGATION = /\b(don't|do not|doesn't|does not|no|not any|none|isn't|aren't|unavailable|out of stock)\b/;
const ABSENCE_CONTEXT = /(have|available|found|stock|catalog|catalogue|offer|carry|sell)/;
const PAIRING_CONTEXT = /(pair|goes with|go with|with any of|work well with|well with|match)/;
const SIZE_TOKEN = /\b(XXL|XL|XS|S|M|L|\d{2})\b/g;

/** Descriptors the model tends to add on its own. Flagged when the product's own text lacks them. */
const RISKY_DESCRIPTORS = ['tapered', 'skinny', 'slim', 'stretchy', 'waterproof', 'zip it up', 'zipped up'];

const productText = (p: CatalogProduct) =>
  normalizeText([p.name, p.category, p.color, p.fit, p.material, p.description].filter(Boolean).join(' '));

const isActive = (p: CatalogProduct) => !p.status || p.status === 'active';
const hasStock = (p: CatalogProduct) => Object.values(p.sizeStock ?? {}).some(n => n > 0);

export const auditReply = (reply: string, catalog: CatalogProduct[], opts: AuditOptions = {}): AuditIssue[] => {
  const issues: AuditIssue[] = [];
  const add = (type: AuditIssueType, detail: string, line: string) => issues.push({ type, detail, line: line.trim() });

  const products = catalog.filter(isActive);
  const lines = reply.split('\n');
  const normLines = lines.map(normalizeText);

  // 1. Prices that are not in the catalog
  const allowedPrices = new Set<number>([...products.map(p => p.price), ...(opts.extraAllowedAmounts ?? [])]);
  lines.forEach(line => {
    for (const m of line.matchAll(/₹\s?(\d[\d,]*)/g)) {
      const amount = Number(m[1].replace(/,/g, ''));
      if (!allowedPrices.has(amount)) add('unknown_price', `₹${amount} is not a catalog price`, line);
    }
  });

  // 2. Contact details that are not on the allow-list
  const allowedEmails = new Set((opts.allowedContacts ?? []).filter(c => c.includes('@')).map(c => c.toLowerCase()));
  const allowedPhones = (opts.allowedContacts ?? []).filter(c => !c.includes('@')).map(c => c.replace(/\D/g, ''));
  lines.forEach(line => {
    for (const m of line.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) {
      if (!allowedEmails.has(m[0].toLowerCase())) add('unknown_contact', `${m[0]} is not an allowed contact`, line);
    }
    for (const m of line.matchAll(/\+?\d[\d\s-]{8,}\d/g)) {
      const digits = m[0].replace(/\D/g, '');
      if (digits.length >= 10 && !allowedPhones.some(p => p.endsWith(digits) || digits.endsWith(p))) {
        add('unknown_contact', `${m[0].trim()} is not an allowed contact`, line);
      }
    }
  });

  // 3. "We don't have <fit> <type>" while such a product exists and is in stock
  const fits = [...new Set(products.map(p => p.fit?.toLowerCase()).filter((f): f is string => !!f && f !== 'one size'))];
  const sentences = reply.split(/(?<=[.!?])\s+|\n/).filter(Boolean);
  sentences.forEach(sentence => {
    const n = normalizeText(sentence);
    if (!NEGATION.test(n) || !ABSENCE_CONTEXT.test(n)) return;
    for (const fit of fits) {
      if (!n.includes(fit)) continue;
      for (const aliases of TYPE_ALIASES) {
        if (!aliases.some(a => n.includes(a))) continue;
        const match = products.find(
          p => p.fit?.toLowerCase() === fit && hasStock(p) && aliases.some(a => productText(p).includes(a)),
        );
        if (match) add('false_unavailable', `says there is no ${fit} ${aliases[0]}, but "${match.name}" exists and is in stock`, sentence);
      }
    }
  });

  // 4. A product listed under a fit it does not have ("three oversized hoodies" + a Boxy one)
  let ctx: { fit: string; left: number } | null = null;
  normLines.forEach((n, i) => {
    const named = products.filter(p => n.includes(normalizeText(p.name)));
    const mentionedFit = fits.find(f => n.includes(f));
    if (named.length === 0 && mentionedFit && !PAIRING_CONTEXT.test(n)) {
      ctx = { fit: mentionedFit, left: 10 };
      return;
    }
    if (ctx && named.length) {
      for (const p of named) {
        const pf = p.fit?.toLowerCase();
        if (pf && pf !== 'one size' && pf !== ctx.fit && !n.includes(pf) && !/\b(not|rather than|instead|different)\b/.test(n)) {
          add('fit_mismatch', `"${p.name}" has fit ${p.fit}, but is listed under ${ctx.fit}`, lines[i]);
        }
      }
    }
    if (ctx && --ctx.left <= 0) ctx = null;
  });

  // 5. Sizes that are sold out or not offered, in table rows and "sizes ..." phrases
  normLines.forEach((n, i) => {
    const named = products.filter(p => n.includes(normalizeText(p.name)));
    if (named.length !== 1) return;
    const p = named[0];
    const segments: string[] = [];
    if (lines[i].includes('|')) {
      const cells = lines[i].split('|');
      segments.push(cells[cells.length - 2] ?? '');
    }
    const phrase = lines[i].match(/sizes?\b[^.\n|]*/i);
    if (phrase) segments.push(phrase[0]);
    for (const seg of segments) {
      for (const m of seg.matchAll(SIZE_TOKEN)) {
        const key = Object.keys(p.sizeStock ?? {}).find(k => k.toUpperCase() === m[1]);
        if (key === undefined || !(p.sizeStock[key] > 0)) {
          add('size_not_in_stock', `size ${m[1]} of "${p.name}" is ${key === undefined ? 'not offered' : 'sold out'}`, lines[i]);
        }
      }
    }
  });

  // 6. Details the product's own data never states
  normLines.forEach((n, i) => {
    const named = products.filter(p => n.includes(normalizeText(p.name)));
    if (named.length !== 1) return;
    const text = productText(named[0]);
    for (const word of RISKY_DESCRIPTORS) {
      if (n.includes(word) && !text.includes(word)) {
        add('unsupported_descriptor', `"${word}" is not in the data for "${named[0].name}"`, lines[i]);
      }
    }
  });

  return issues;
};
