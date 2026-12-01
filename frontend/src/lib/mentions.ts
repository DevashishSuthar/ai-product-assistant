/**
 * Which of the retrieved products did the answer actually talk about?
 * The system prompt tells the model to use exact product names, so a tolerant name match is
 * enough. Cards follow the order in which the answer mentions them.
 */
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u2010-\u2015\u2212]/g, '-') // any dash -> "-"
    .replace(/[*_`]/g, '') // markdown emphasis
    .replace(/\s*-\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export const mentionedProductIds = (
  content: string,
  candidates: { productId: string; productName: string }[],
  limit = 6,
): string[] => {
  const text = normalize(content)

  const hits = candidates
    .map(c => {
      const name = normalize(c.productName)
      return { id: c.productId, name, at: name ? text.indexOf(name) : -1 }
    })
    .filter(h => h.at !== -1)

  // "Cargo Pants Black" is a prefix of "Cargo Pants Black Washed": keep only the longer match
  const longest = hits.filter(
    h => !hits.some(o => o !== h && o.at === h.at && o.name.length > h.name.length && o.name.startsWith(h.name)),
  )

  const seen = new Set<string>()
  return longest
    .sort((a, b) => a.at - b.at)
    .filter(h => (seen.has(h.id) ? false : (seen.add(h.id), true)))
    .slice(0, limit)
    .map(h => h.id)
}
