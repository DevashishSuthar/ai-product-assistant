import type { Product } from '../types/api'
import { formatPrice, unique } from './utils'

const FALLBACK_PROMPTS = [
  'Show me top products from the catalog',
  'Help me choose the right item',
  'Recommend the best deals available',
]

const FALLBACK_QUERIES = [
  'Search the product catalog',
  'Find top recommendations for my needs',
  'Compare popular products',
]

const firstCategories = (products: Product[], count: number) => unique(products.map(p => p.category)).slice(0, count)

/** "Under ₹X" cap derived from the real catalog: the next 500 above the category's median price. */
const priceCapFor = (products: Product[], category: string): number => {
  const prices = products.filter(p => p.category === category).map(p => p.price).sort((a, b) => a - b)
  const median = prices[Math.floor(prices.length / 2)] ?? 0
  return (Math.floor(median / 500) + 1) * 500
}

/** Quick-reply chips under the chat input, built from what the store really sells. */
export const buildChatPrompts = (products: Product[]): string[] => {
  if (!products.length) return FALLBACK_PROMPTS

  const [first, second] = firstCategories(products, 3)
  const [a, b] = products.filter(p => p.category === first)

  const prompts: string[] = []
  if (first) prompts.push(`Top ${first.toLowerCase()} products`)
  if (second) prompts.push(`Best ${second.toLowerCase()} under ${formatPrice(priceCapFor(products, second))}`)
  if (a && b) prompts.push(`Compare ${a.name} vs ${b.name}`)
  prompts.push("What's your return policy?")
  return prompts
}

/** Example queries for the admin retrieval tester. */
export const buildDebugQueries = (products: Product[]): string[] => {
  if (!products.length) return FALLBACK_QUERIES

  const [first, second] = firstCategories(products, 2)
  const [nameA, nameB] = unique(products.map(p => p.name.split(' ')[0])).slice(0, 2)

  const queries: string[] = []
  if (first) queries.push(`Top ${first.toLowerCase()} products`)
  if (second) queries.push(`Best ${second.toLowerCase()} for everyday use`)
  if (nameA && nameB) queries.push(`Compare ${nameA} vs ${nameB}`)
  return queries.length ? queries : FALLBACK_QUERIES
}
