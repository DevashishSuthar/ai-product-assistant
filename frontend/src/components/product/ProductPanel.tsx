import { useState } from 'react'
import { Search, X } from 'lucide-react'
import type { Product } from '../../types/api'
import { useCatalog } from '../../context/catalog'
import { formatPrice, PRICE_FILTER_CAPS } from '../../lib/currency'
import ProductDetailModal from './ProductDetailModal'

type Filter = { id: string; label: string; test: (p: Product) => boolean }

const ALL_FILTER: Filter = { id: 'all', label: 'All', test: () => true }

const buildFilters = (products: Product[]): Filter[] => [
  ALL_FILTER,
  ...PRICE_FILTER_CAPS.map(cap => ({
    id: `under-${cap}`,
    label: `Under ${formatPrice(cap)}`,
    test: (p: Product) => p.price < cap,
  })),
  // Categories come from the catalog itself, so the chips never go stale
  ...Array.from(new Set(products.map(p => p.category))).map(category => ({
    id: `cat-${category}`,
    label: category,
    test: (p: Product) => p.category === category,
  })),
]

/** Browse-only catalog. The chat shows its own product suggestions inline; this panel is never replaced. */
const ProductPanel = () => {
  const { products, loading, error } = useCatalog()
  const [activeFilterId, setActiveFilterId] = useState('all')
  const [viewProduct, setViewProduct] = useState<Product | null>(null)

  const filters = buildFilters(products)
  const activeFilter = filters.find(f => f.id === activeFilterId) ?? ALL_FILTER
  const filtered = products.filter(activeFilter.test)
  const loadFailed = error && products.length === 0

  return (
    <>
      <aside className="flex flex-col h-full min-h-0 w-full lg:w-[400px] lg:shrink-0 lg:border-r border-graphite bg-void overflow-hidden">
        <div className="px-5 pt-5 pb-3 border-b border-graphite">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-ink tracking-[-0.02em]">Catalog</h2>
            <span className="text-xs text-ink-fade num">
              {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {filters.map(f => (
              <button
                key={f.id}
                onClick={() => setActiveFilterId(f.id)}
                aria-pressed={activeFilter.id === f.id}
                className={`px-3 py-1 rounded-full text-xs cursor-pointer border-none whitespace-nowrap select-none ${
                  activeFilter.id === f.id ? 'bg-white text-void font-medium' : 'bg-white/5 text-mist hover:bg-white/10'
                  }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl bg-carbon p-4 skeleton h-[104px]" aria-hidden="true" />
            ))
          ) : loadFailed ? (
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
                    onClick={() => setActiveFilterId('all')}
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
                <span className="block text-sm text-ink num">{formatPrice(p.price)}</span>
              </button>
            ))
          )}
        </div>
      </aside>

      {viewProduct && <ProductDetailModal product={viewProduct} onClose={() => setViewProduct(null)} />}
    </>
  )
}

export default ProductPanel;