import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { Product } from '../../types/api'
import { useCatalog } from '../../context/catalog'
import { formatPrice, PRICE_FILTER_CAPS, unique } from '../../lib/utils'
import { EmptyState } from '../shared/States'
import ProductCard from './ProductCard'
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
  ...unique(products.map(p => p.category)).map(category => ({
    id: `cat-${category}`,
    label: category,
    test: (p: Product) => p.category === category,
  })),
]

// Two columns in the 400px sidebar, more when the panel takes the full width on small screens
const GRID = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3 content-start'

/** Browse-only catalog. The chat shows its own product suggestions inline; this panel is never replaced. */
const ProductPanel = () => {
  const { products, loading, error } = useCatalog()
  const [activeFilterId, setActiveFilterId] = useState('all')
  const [viewProduct, setViewProduct] = useState<Product | null>(null)

  const filters = useMemo(() => buildFilters(products), [products])
  const activeFilter = filters.find(f => f.id === activeFilterId) ?? ALL_FILTER
  const filtered = useMemo(() => products.filter(activeFilter.test), [products, activeFilter])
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

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className={GRID} aria-hidden="true">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="rounded-xl bg-carbon skeleton aspect-[4/6]" />
              ))}
            </div>
          ) : loadFailed ? (
              <div role="alert">
                <EmptyState icon={X} title="Couldn't load products">
                  <p className="text-xs">Please check your connection and try again.</p>
                </EmptyState>
            </div>
          ) : filtered.length === 0 ? (
                <EmptyState icon={Search} title="No products match this filter">
              <button
                    onClick={() => setActiveFilterId('all')}
                className="text-xs text-mist underline cursor-pointer bg-transparent border-none"
              >
                Show all products
              </button>
                </EmptyState>
          ) : (
                  <div className={GRID}>
                    {filtered.map(p => (
                      <ProductCard key={p.id} product={p} onSelect={setViewProduct} />
                    ))}
                  </div>
          )}
        </div>
      </aside>

      {viewProduct && <ProductDetailModal product={viewProduct} onClose={() => setViewProduct(null)} />}
    </>
  )
}

export default ProductPanel;