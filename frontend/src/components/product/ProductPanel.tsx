import { useState, useEffect } from 'react'
import type { Product } from '../../services/api'
import type { SearchResult } from '../../services/api'
import { productApi } from '../../services/api'
import { Search, Sparkles, X } from 'lucide-react'

const FILTERS = ['All', 'Under ₹5000', 'Under ₹15000', 'Running', 'Headphones', 'Laptops']

const filterProducts = (products: Product[], activeFilter: string): Product[] => {
  switch (activeFilter) {
    case 'Under ₹5000':  return products.filter(p => p.price < 5000)
    case 'Under ₹15000': return products.filter(p => p.price < 15000)
    case 'Running':      return products.filter(p => p.category === 'Running')
    case 'Headphones':   return products.filter(p => p.category === 'Headphones')
    case 'Laptops':      return products.filter(p => p.category === 'Laptops')
    default:             return products
  }
}

const formatPrice = (n: number, currency: 'INR' | 'USD') => {
  if (currency === 'USD') return '$' + (n / 83).toFixed(2)
  return '₹' + n.toLocaleString('en-IN')
}

interface ProductPanelProps {
  searchResults?: SearchResult[] | null
  searchQuery?:   string
}

const ProductPanel = ({ searchResults, searchQuery }: ProductPanelProps) => {
  const [activeFilter, setActiveFilter] = useState('All')
  const [viewProduct,  setViewProduct]  = useState<Product | null>(null)
  const [currency,     setCurrency]     = useState<'INR' | 'USD'>('INR')
  const [products,     setProducts]     = useState<Product[]>([])
  const [loading,      setLoading]      = useState(true)

  useEffect(() => {
    productApi.list()
      .then(setProducts)
      .catch(() => {/* silently fail */})
      .finally(() => setLoading(false))
  }, [])

  const isAIMode = searchResults != null
  const filtered = filterProducts(products, activeFilter)

  return (
    <>
      <aside className="flex flex-col h-full bg-surface-raised border-r border-border-subtle w-[30%] min-w-70 max-w-90">
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-border-subtle">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5 min-w-0">
              {isAIMode
                ? <Sparkles size={13} className="text-accent-blue shrink-0" />
                : null}
              <h2 className="text-sm font-semibold text-text-bright tracking-[-0.01em] truncate">
                {isAIMode ? 'AI Recommendations' : 'Recommended Products'}
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center rounded-full border border-border-muted bg-surface-hover text-[11px] font-medium overflow-hidden">
                <button
                  onClick={() => setCurrency('INR')}
                  className={`px-2.5 py-1 cursor-pointer transition-colors ${
                    currency === 'INR'
                      ? 'bg-accent-blue-subtle text-accent-blue-light border-r border-accent-border'
                      : 'text-text-subtle hover:text-text-secondary border-r border-border-muted'
                  }`}
                >
                  ₹ INR
                </button>
                <button
                  onClick={() => setCurrency('USD')}
                  className={`px-2.5 py-1 cursor-pointer transition-colors ${
                    currency === 'USD'
                      ? 'bg-accent-blue-subtle text-accent-blue-light'
                      : 'text-text-subtle hover:text-text-secondary'
                  }`}
                >
                  $ USD
                </button>
              </div>
              <span className="text-[11px] text-text-subtle bg-surface-hover border border-border-muted px-2 py-0.5 rounded-full">
                {isAIMode ? searchResults!.length : filtered.length} items
              </span>
            </div>
          </div>

          {/* AI query label OR filter chips */}
          {isAIMode ? (
            <div className="flex items-center gap-1.5 text-[11px] text-text-subtle">
              <Search size={11} className="shrink-0" />
              <span className="truncate">"{searchQuery}"</span>
            </div>
          ) : (
            <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
              {FILTERS.map(f => (
                <button
                  key={f}
                  onClick={() => setActiveFilter(f)}
                  className={`inline-flex items-center gap-1 px-3 py-1.25 rounded-chip text-xs font-medium cursor-pointer border whitespace-nowrap select-none transition-[background,color,border-color] duration-[0.12s] ${
                    activeFilter === f
                      ? 'bg-accent-blue-subtle border-accent-blue text-accent-blue-light'
                      : 'bg-surface-overlay border-border-muted text-text-dim hover:bg-accent-blue-subtle hover:border-accent-blue hover:text-accent-blue-light'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product list */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
          {isAIMode ? (
            searchResults!.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2">
                <X size={28} className="text-text-faint" />
                <p className="text-[13px] text-text-subtle">No results found</p>
              </div>
            ) : (
              searchResults!.map((r, i) => (
                <div
                  key={r.productId}
                  className="bg-surface-overlay border border-border-default rounded-card p-3 transition-[border-color] duration-150 hover:border-accent-border"
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <p className="text-[13px] font-semibold text-text-bright leading-snug">{r.productName}</p>
                    <span className="text-[10px] text-text-subtle border border-border-default px-1.5 py-0.5 rounded shrink-0">{r.category}</span>
                  </div>
                  <p className="text-[11px] text-text-muted leading-relaxed line-clamp-3 mb-2">{r.content}</p>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-accent-blue-light bg-accent-blue-subtle border border-accent-border px-2 py-0.5 rounded-full">
                      {Math.round(r.score * 100)}% match
                    </span>
                    <span className="text-[10px] text-text-disabled">#{i + 1}</span>
                  </div>
                </div>
              ))
            )
          ) : (
            filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2">
                <Search size={28} className="text-text-faint" />
                <p className="text-[13px] text-text-subtle">No products match this filter</p>
              </div>
            ) : loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="bg-surface-overlay border border-border-default rounded-card p-3 animate-pulse">
                  <div className="h-16 rounded-lg bg-surface-elevated mb-3" />
                  <div className="h-3 w-3/4 bg-surface-elevated rounded mb-2" />
                  <div className="h-3 w-1/2 bg-surface-elevated rounded" />
                </div>
              ))
            ) : (
              filtered.map(p => (
                <div
                  key={p.id}
                  className="bg-surface-overlay border border-border-default rounded-card p-3 transition-[border-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-card hover:border-accent-blue cursor-pointer"
                  onClick={() => setViewProduct(p)}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <p className="text-[13px] font-semibold text-text-bright leading-snug">{p.name}</p>
                    <span className="text-[10px] text-text-subtle border border-border-default px-1.5 py-0.5 rounded shrink-0">{p.category}</span>
                  </div>
                  <p className="text-[11px] text-text-muted leading-relaxed line-clamp-2 mb-2">{p.description}</p>
                  <p className="text-sm font-bold text-text-primary">{formatPrice(p.price, currency)}</p>
                </div>
              ))
            )
          )}
        </div>
      </aside>

      {viewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setViewProduct(null)}
        >
          <div
            className="w-full max-w-sm overflow-hidden bg-surface-overlay border border-border-muted rounded-2xl p-5"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <p className="text-[11px] text-text-subtle mb-0.5">{viewProduct.category}</p>
                <h3 className="text-[17px] font-bold text-text-primary leading-[1.3]">{viewProduct.name}</h3>
              </div>
            </div>
            <p className="text-[13px] text-text-dim mt-2.5 mb-3">{viewProduct.description}</p>
            <p className="text-[22px] font-bold text-text-primary mb-4">{formatPrice(viewProduct.price, currency)}</p>
            <button
              className="w-full py-2 text-xs font-semibold rounded-lg text-white border-none cursor-pointer bg-accent-blue hover:bg-accent-hover transition-colors"
              onClick={() => setViewProduct(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export default ProductPanel
