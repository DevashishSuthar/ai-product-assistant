/**
 * Single source of truth for money on the backend. The store sells in Indian rupees only:
 * products.price is stored as WHOLE RUPEES (1999 = ₹1,999), never paise or cents.
 * The frontend mirrors this in fe/src/lib/currency.ts.
 */
export const CURRENCY = { code: 'INR', symbol: '₹', locale: 'en-IN' } as const;

export const formatPrice = (rupees: number): string =>
  `${CURRENCY.symbol}${rupees.toLocaleString(CURRENCY.locale)}`;
