import { useState, useEffect } from 'react'
import { Search, X } from 'lucide-react'
import type { SearchResult, Product } from '../../types/api'
import { productService } from '../../services/product'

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

// Display-only conversion; set VITE_INR_PER_USD to keep it current
const INR_PER_USD = Number(import.meta.env.VITE_INR_PER_USD) || 83

const formatPrice = (n: number, currency: 'INR' | 'USD') => {
  if (currency === 'USD') return '$' + (n / INR_PER_USD).toFixed(2)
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
  const [loadError,    setLoadError]    = useState(false)

  useEffect(() => {
    productService.list()
      .then(setProducts)
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false))
  }, [])

  const isAIMode = searchResults != null
  const filtered = filterProducts(products, activeFilter)

  const count = isAIMode ? searchResults!.length : filtered.length

  useEffect(() => {
    if (!viewProduct) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setViewProduct(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [viewProduct])

  return (
    <>
      <aside className="flex flex-col h-full min-h-0 w-full lg:w-[400px] lg:shrink-0 lg:border-r border-graphite bg-void overflow-hidden">
        <div className="px-5 pt-5 pb-3 border-b border-graphite">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-ink tracking-[-0.02em]">
              {isAIMode ? 'Recommended for you' : 'Catalog'}
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-ink-fade num">
                {count} {count === 1 ? 'item' : 'items'}
              </span>
            <div role="group" aria-label="Currency" className="flex items-center rounded-md bg-white/5 p-0.5 text-xs shrink-0">
                {(['INR', 'USD'] as const).map(c => (
                  <button
                    key={c}
                    onClick={() => setCurrency(c)}
                    aria-pressed={currency === c}
                    className={`px-2 py-0.5 rounded-[4px] cursor-pointer border-none ${
                      currency === c ? 'bg-white/15 text-ink' : 'bg-transparent text-ink-fade hover:text-ink'
                    }`}
                  >
                    {c === 'INR' ? '₹' : '$'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAIMode ? (
              <div className="flex items-center gap-1.5 text-xs text-ink-fade min-w-0">
                <Search size={12} className="shrink-0" aria-hidden="true" />
                <span className="truncate">“{searchQuery}”</span>
              </div>
            ) : (
              <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
                {FILTERS.map(f => (
                  <button
                    key={f}
                    onClick={() => setActiveFilter(f)}
                    aria-pressed={activeFilter === f}
                    className={`px-3 py-1 rounded-full text-xs cursor-pointer border-none whitespace-nowrap select-none ${
                      activeFilter === f ? 'bg-white text-void font-medium' : 'bg-white/5 text-mist hover:bg-white/10'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
          {isAIMode ? (
            searchResults!.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
                <X size={22} className="text-ink-faint" aria-hidden="true" />
                <p className="text-sm text-ink">No matches found</p>
                <p className="text-xs text-ink-fade">Try a broader description or a different category.</p>
              </div>
            ) : (
              searchResults!.map((r, i) => (
                <article
                  key={r.productId}
                  className={`message-enter rounded-xl p-4 transition-colors hover:bg-obsidian ${i === 0 ? "bg-obsidian shadow-[inset_0_0_0_1px_rgba(228,242,34,0.45)]" : "bg-carbon shadow-card"}`}
                  style={{ animationDelay: `${Math.min(i, 5) * 40}ms` }}
                >
                  <div className="flex items-start justify-between gap-3 mb-1.5">
                    <h3 className="text-sm font-medium text-ink leading-snug">{r.productName}</h3>
                    <span className="text-xs text-ink-fade rounded-xs bg-white/5 px-1.5 py-0.5 shrink-0">{r.category}</span>
                  </div>
                  <p className="text-xs text-ink-fade leading-relaxed line-clamp-3 mb-3">{r.content}</p>
                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-1 rounded-full bg-white/5 overflow-hidden">
                      <div className="h-full rounded-full bg-lime" style={{ width: `${Math.round(r.score * 100)}%` }} />
                    </div>
                    <span className="text-xs text-ink num">{Math.round(r.score * 100)}% match{i === 0 ? " (best)" : ""}</span>
                  </div>
                </article>
              ))
            )
          ) : loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl bg-carbon p-4 skeleton h-[104px]" aria-hidden="true" />
            ))
          ) : loadError ? (
            <div role="alert" className="flex flex-col items-center justify-center h-full gap-2 text-center">
              <X size={22} className="text-ink-faint" aria-hidden="true" />
              <p className="text-sm text-ink">Couldn't load products</p>
              <p className="text-xs text-ink-fade">Please check your connection and try again.</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
              <Search size={22} className="text-ink-faint" aria-hidden="true" />
              <p className="text-sm text-ink">No products match this filter</p>
              <button
                onClick={() => setActiveFilter('All')}
                className="text-xs text-mist underline cursor-pointer bg-transparent border-none"
              >
                Show all products
              </button>
            </div>
          ) : (
            filtered.map(p => (
              <button
                key={p.id}
                onClick={() => setViewProduct(p)}
                className="text-left rounded-xl bg-carbon p-4 shadow-card cursor-pointer border-none hover:bg-obsidian active:scale-[0.99] w-full"
              >
                <div className="flex items-start justify-between gap-3 mb-1.5">
                  <span className="text-sm font-medium text-ink leading-snug">{p.name}</span>
                  <span className="text-xs text-ink-fade rounded-xs bg-white/5 px-1.5 py-0.5 shrink-0">{p.category}</span>
                </div>
                <span className="block text-xs text-ink-fade leading-relaxed line-clamp-2 mb-3">{p.description}</span>
                <span className="block text-sm text-ink num">{formatPrice(p.price, currency)}</span>
              </button>
            ))
          )}
        </div>
      </aside>

      {viewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
          onClick={() => setViewProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={viewProduct.name}
            className="scale-in relative w-full max-w-sm rounded-xl bg-carbon p-6 shadow-modal"
            onClick={e => e.stopPropagation()}
          >
            <p className="text-xs text-ink-fade mb-1">{viewProduct.category}</p>
            <h3 className="text-lg font-semibold text-ink leading-tight tracking-[-0.02em] mb-2.5">{viewProduct.name}</h3>
            <p className="text-sm text-ink-fade leading-relaxed mb-5">{viewProduct.description}</p>
            <p className="text-2xl text-ink num mb-5">{formatPrice(viewProduct.price, currency)}</p>
            <button
              autoFocus
              className="w-full py-2.5 text-sm font-medium rounded-md text-void border-none cursor-pointer bg-lime hover:bg-lime-hover"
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
