import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { productService } from '../services/product'
import type { Product } from '../types/api'
import { CatalogContext, type CatalogState } from './catalog'

/** Fetches the active catalog once and shares it with the chat, the browse panel and the admin tabs. */
const CatalogProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setProducts(await productService.list({ status: 'active' }))
      setError(false)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo<CatalogState>(
    () => ({ products, productsById: new Map(products.map(p => [p.id, p])), loading, error, refresh }),
    [products, loading, error, refresh],
  )

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export default CatalogProvider
