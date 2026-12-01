/**
 * Single source of truth for money in the UI. The store sells in Indian rupees only, and
 * Product.price is WHOLE RUPEES (1999 = ₹1,999), never paise or cents. Mirrors be/src/utils/currency.ts.
 */
export const CURRENCY = { code: 'INR', symbol: '₹', locale: 'en-IN' } as const

export const formatPrice = (rupees: number): string =>
  `${CURRENCY.symbol}${rupees.toLocaleString(CURRENCY.locale)}`

/** Price caps offered as quick filters in the catalog sidebar. */
export const PRICE_FILTER_CAPS = [2000, 5000] as const
