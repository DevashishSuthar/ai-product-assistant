import { findBracketPlaceholders, resolvePlaceholders } from "./policyTemplate";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Postgres throws (-> 500) on a malformed uuid; check first so we can return a clean 400. */
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

export type ProductInput = {
  sku?: string;
  name?: string;
  description?: string;
  category?: string;
  price?: number;
  color?: string | null;
  fit?: string | null;
  material?: string | null;
  sizeStock?: Record<string, number>;
  status?: "active" | "draft";
};

const MAX_SIZES = 20;
const MAX_SIZE_LABEL = 12;
const MAX_TEXT = 100;

/**
 * Whitelists product fields (no mass-assignment of id/createdAt/etc.) and validates types.
 * partial = true for updates (every field optional).
 */
export const parseProductInput = (
  body: any,
  { partial = false }: { partial?: boolean } = {}
): { data?: ProductInput; error?: string } => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object" };
  }

  const data: ProductInput = {};

  for (const key of ["sku", "name", "description", "category"] as const) {
    const v = body[key];
    if (v === undefined) {
      if (!partial) return { error: `"${key}" is required` };
      continue;
    }
    if (typeof v !== "string" || !v.trim()) {
      return { error: `"${key}" must be a non-empty string` };
    }
    data[key] = v.trim();
  }

  if (body.price === undefined || body.price === null || body.price === "") {
    if (!partial) return { error: '"price" is required' };
  } else {
    // Number() coerces [5], true and similar to numbers, so reject non number/string types first
    const price = typeof body.price === "number" || typeof body.price === "string" ? Number(body.price) : NaN;
    if (!Number.isInteger(price) || price < 0) {
      return { error: '"price" must be a non-negative integer' };
    }
    data.price = price;
  }

  // Optional garment text fields: "" or null clears the value (stored as null)
  for (const key of ["color", "fit", "material"] as const) {
    const v = body[key];
    if (v === undefined) continue;
    if (v === null) { data[key] = null; continue; }
    if (typeof v !== "string") return { error: `"${key}" must be a string` };
    const trimmed = v.trim();
    if (trimmed.length > MAX_TEXT) return { error: `"${key}" must be at most ${MAX_TEXT} characters` };
    data[key] = trimmed || null;
  }

  if (body.status !== undefined) {
    if (body.status !== "active" && body.status !== "draft") {
      return { error: '"status" must be "active" or "draft"' };
    }
    data.status = body.status;
  }

  if (body.sizeStock !== undefined) {
    const raw = body.sizeStock;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { error: '"sizeStock" must be an object like {"S": 5, "M": 0}' };
    }
    const entries = Object.entries(raw);
    if (entries.length > MAX_SIZES) return { error: `"sizeStock" can have at most ${MAX_SIZES} sizes` };
    const stock: Record<string, number> = {};
    for (const [label, qty] of entries) {
      const size = label.trim();
      if (!size || size.length > MAX_SIZE_LABEL) {
        return { error: `size labels must be 1-${MAX_SIZE_LABEL} characters` };
      }
      if (size in stock) return { error: `duplicate size "${size}"` };
      if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 0 || qty > 100000) {
        return { error: `stock for size "${size}" must be a whole number of 0 or more` };
      }
      stock[size] = qty;
    }
    data.sizeStock = stock;
  }

  return { data };
};
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

export type Pagination = { page: number; pageSize: number };

const POSITIVE_INT_RE = /^[1-9]\d{0,8}$/;

/**
 * Reads ?page= and ?limit= from a query string.
 *  - neither present  -> data is null (caller keeps its old "return everything" behaviour)
 *  - either present   -> both are validated; a missing one falls back to page 1 / DEFAULT_PAGE_SIZE
 *  - limit is clamped to MAX_PAGE_SIZE so a client cannot ask for the whole table in one go
 */
export const parsePagination = (
  query: Record<string, unknown>
): { data?: Pagination | null; error?: string } => {
  const { page, limit } = query;
  if (page === undefined && limit === undefined) return { data: null };

  const parse = (value: unknown, fallback: number, name: string) => {
    if (value === undefined) return { value: fallback };
    if (typeof value !== "string" || !POSITIVE_INT_RE.test(value)) {
      return { error: `"${name}" must be a positive integer` };
    }
    return { value: Number(value) };
  };

  const p = parse(page, 1, "page");
  if (p.error) return { error: p.error };
  const l = parse(limit, DEFAULT_PAGE_SIZE, "limit");
  if (l.error) return { error: l.error };

  return { data: { page: p.value!, pageSize: Math.min(l.value!, MAX_PAGE_SIZE) } };
};

export type PolicyInput = {
  slug?: string;
  type?: string;
  title?: string;
  summary?: string;
  content?: string;
  status?: "active" | "draft";
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const POLICY_LIMITS = { slug: 60, type: 40, title: 120, summary: 500, content: 5000 } as const;

/** "{{SUPPORT_EMAIL}}" or "[SUPPORT EMAIL]" left in text would be quoted to shoppers as-is. */
const unresolvedPlaceholders = (text: string): string[] => [
  ...resolvePlaceholders(text, {}).missing.map((k) => `{{${k}}}`),
  ...findBracketPlaceholders(text),
];

/**
 * Whitelists policy fields and validates them. partial = true for updates (every field optional).
 * `slug` is only accepted on create: it is the seed script's upsert key, so it is fixed afterwards
 * and silently ignored on update.
 */
export const parsePolicyInput = (
  body: any,
  { partial = false }: { partial?: boolean } = {}
): { data?: PolicyInput; error?: string } => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object" };
  }

  const data: PolicyInput = {};
  const fields = (partial ? ["type", "title", "summary", "content"] : ["slug", "type", "title", "summary", "content"]) as
    (keyof typeof POLICY_LIMITS)[];

  for (const key of fields) {
    const v = body[key];
    if (v === undefined) {
      if (!partial) return { error: `"${key}" is required` };
      continue;
    }
    if (typeof v !== "string" || !v.trim()) return { error: `"${key}" must be a non-empty string` };

    const trimmed = key === "slug" || key === "type" ? v.trim().toLowerCase() : v.trim();
    if (trimmed.length > POLICY_LIMITS[key]) return { error: `"${key}" must be at most ${POLICY_LIMITS[key]} characters` };
    if (key === "slug" && !SLUG_RE.test(trimmed)) {
      return { error: '"slug" must be lowercase letters, numbers and single hyphens, e.g. "return-window"' };
    }
    if (key === "title" || key === "summary" || key === "content") {
      const unresolved = unresolvedPlaceholders(trimmed);
      if (unresolved.length) return { error: `"${key}" has an unresolved placeholder: ${unresolved.join(", ")}` };
    }
    data[key] = trimmed;
  }

  if (body.status !== undefined) {
    if (body.status !== "active" && body.status !== "draft") {
      return { error: '"status" must be "active" or "draft"' };
    }
    data.status = body.status;
  }

  return { data };
};