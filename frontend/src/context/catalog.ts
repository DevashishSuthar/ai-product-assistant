import { createContext, useContext } from 'react'
import type { Product } from '../types/api'

export interface CatalogState {
  /** Active products only (drafts are never shown to shoppers). */
  products: Product[]
  productsById: Map<string, Product>
  loading: boolean
  error: boolean
  /** Re-fetch after the admin changes the catalog. */
  refresh: () => Promise<void>
}

export const CatalogContext = createContext<CatalogState | null>(null)

export const useCatalog = (): CatalogState => {
  const ctx = useContext(CatalogContext)
  if (!ctx) throw new Error('useCatalog must be used inside <CatalogProvider>')
  return ctx
}
