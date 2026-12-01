import type { SizeStock } from '../types/api'

/** Sizes with at least one unit left, in the order they were entered. */
export const inStockSizes = (stock: SizeStock | null | undefined): string[] =>
  Object.keys(stock ?? {}).filter(size => stock![size] > 0)

/** Short label for tables: "S M L", "Sold out", or "—" when stock isn't tracked. */
export const stockSummary = (stock: SizeStock | null | undefined): string => {
  if (!stock || Object.keys(stock).length === 0) return '—'
  const available = inStockSizes(stock)
  return available.length ? available.join(' ') : 'Sold out'
}
