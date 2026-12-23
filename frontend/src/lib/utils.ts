import type { SizeStock } from '../types/api'

/**
 * Small pure helpers shared across the app. Anything that is used by more than one component
 * and has no React in it belongs here, rather than in a new one-function file.
 */

// Errors

/** Message of a caught value, or `fallback` when it is not an Error (catch clauses give `unknown`). */
export const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback

// Money

/**
 * The store sells in Indian rupees only, and Product.price is WHOLE RUPEES (1999 = ₹1,999),
 * never paise or cents. Mirrors be/src/utils/currency.ts.
 */
export const CURRENCY = { code: 'INR', symbol: '₹', locale: 'en-IN' } as const

export const formatPrice = (rupees: number): string =>
  `${CURRENCY.symbol}${rupees.toLocaleString(CURRENCY.locale)}`

/** Price caps offered as quick filters in the catalog sidebar. */
export const PRICE_FILTER_CAPS = [2000, 5000] as const

// Dates

const LOCALE = CURRENCY.locale

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })

export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })

export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })

// Text & collections

export const truncate = (text: string, max: number): string =>
  text.length <= max ? text : `${text.slice(0, max).trimEnd()}…`

/** Distinct values, in first-seen order. */
export const unique = <T>(items: readonly T[]): T[] => Array.from(new Set(items))

// Stock

/** Sizes with at least one unit left, in the order they were entered. */
export const inStockSizes = (stock: SizeStock | null | undefined): string[] =>
  Object.entries(stock ?? {})
    .filter(([, qty]) => qty > 0)
    .map(([size]) => size)

/** True when the product has any size rows at all (an empty object means "stock not tracked"). */
export const tracksStock = (stock: SizeStock | null | undefined): boolean =>
  Object.keys(stock ?? {}).length > 0

/** Short label for tables and cards: "S M L", "Sold out", or "—" when stock isn't tracked. */
export const stockSummary = (stock: SizeStock | null | undefined): string => {
  if (!tracksStock(stock)) return '—'
  const available = inStockSizes(stock)
  return available.length ? available.join(' ') : 'Sold out'
}

export const isSoldOut = (stock: SizeStock | null | undefined): boolean =>
  tracksStock(stock) && inStockSizes(stock).length === 0
