const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Postgres throws (-> 500) on a malformed uuid; check first so we can return a clean 400. */
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

export type ProductInput = {
  name?: string;
  description?: string;
  category?: string;
  price?: number;
};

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

  for (const key of ["name", "description", "category"] as const) {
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

  return { data };
};
