/**
 * policies.json keeps business-specific details (support email, WhatsApp number, grievance officer, ...)
 * as {{TOKENS}} so they live in .env instead of in the repo. They are filled in when seeding, so
 * the chat never sees a placeholder.
 */
export const resolvePlaceholders = (
  text: string,
  values: Record<string, string | undefined>
): { text: string; missing: string[] } => {
  const missing = new Set<string>();
  const resolved = text.replace(/\{\{\s*([A-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
    const value = values[key]?.trim();
    if (!value) {
      missing.add(key);
      return `{{${key}}}`;
    }
    return value;
  });
  return { text: resolved, missing: [...missing] };
};

/** Old-style "[SUPPORT EMAIL]" placeholders that were never converted to {{TOKENS}}. */
export const findBracketPlaceholders = (text: string): string[] =>
  [...text.matchAll(/\[[A-Z][A-Z0-9 _-]{2,}\]/g)].map((m) => m[0]);
