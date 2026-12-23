/**
 * Defensive readers for tool arguments. The model produces these, so treat them like user input:
 * wrong types are dropped (not thrown), strings are trimmed and capped.
 */
export const asString = (v: unknown, max = 100): string | undefined => {
  if (typeof v !== 'string') return undefined;
  const t = v.trim().slice(0, max);
  return t || undefined;
};

/** Models sometimes send numbers as strings ("3000"); accept both. */
export const asInt = (v: unknown): number | undefined => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.round(n) : undefined;
};

export const asBool = (v: unknown): boolean | undefined =>
  typeof v === 'boolean' ? v : v === 'true' ? true : v === 'false' ? false : undefined;

export const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
