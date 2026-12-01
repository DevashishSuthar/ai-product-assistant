import type { Product, ProductInput, SizeStock } from '../types/api'
import type { ProductFormValues } from '../schemas/product'
import { CATEGORIES, FITS } from '../constants/catalog'

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  sku: '',
  name: '',
  category: '',
  description: '',
  price: '',
  color: '',
  fit: '',
  material: '',
  status: 'active',
  sizes: [],
}

type SizeRow = ProductFormValues['sizes'][number]

export const sizeStockToRows = (stock: SizeStock | null | undefined): SizeRow[] =>
  Object.entries(stock ?? {}).map(([size, qty]) => ({ size, qty: String(qty) }))

export const rowsToSizeStock = (rows: SizeRow[]): SizeStock => {
  const out: SizeStock = {}
  for (const row of rows) out[row.size.trim()] = Number(row.qty)
  return out
}

export const productToFormValues = (p: Product): ProductFormValues => ({
  sku: p.sku ?? '',
  name: p.name,
  category: p.category,
  description: p.description,
  price: String(p.price),
  color: p.color ?? '',
  fit: p.fit ?? '',
  material: p.material ?? '',
  status: p.status ?? 'active',
  sizes: sizeStockToRows(p.sizeStock),
})

/** "t-shirts" -> "T-Shirts" when it matches a known option, so filters and embeddings stay consistent. */
const canonical = (value: string, options: readonly string[]) =>
  options.find(o => o.toLowerCase() === value.trim().toLowerCase()) ?? value.trim()

export const formValuesToPayload = (v: ProductFormValues): ProductInput => ({
  sku: v.sku.trim(),
  name: v.name.trim(),
  category: canonical(v.category, CATEGORIES),
  description: v.description.trim(),
  price: Number(v.price),
  color: v.color.trim(),
  fit: canonical(v.fit, FITS),
  material: v.material.trim(),
  sizeStock: rowsToSizeStock(v.sizes),
  status: v.status,
})
