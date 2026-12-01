import { useState } from 'react'
import type { MessageSource } from '../../types'
import type { Product } from '../../types/api'
import { useCatalog } from '../../context/catalog'
import { mentionedProductIds } from '../../lib/mentions'
import { formatPrice } from '../../lib/currency'
import { stockSummary } from '../../lib/stock'
import ProductDetailModal from '../product/ProductDetailModal'

interface ProductSuggestionsProps {
  /** The finished answer text; only products it actually names get a card. */
  content: string
  /** Products retrieved for this answer. */
  sources?: MessageSource[]
}

const ProductSuggestions = ({ content, sources }: ProductSuggestionsProps) => {
  const { productsById } = useCatalog()
  const [viewProduct, setViewProduct] = useState<Product | null>(null)

  if (!sources?.length) return null

  // Live catalog data (price, stock), not the text that was embedded; drafts and deleted products drop out
  const products = mentionedProductIds(content, sources)
    .map(id => productsById.get(id))
    .filter((p): p is Product => Boolean(p))

  if (products.length === 0) return null

  return (
    <>
      <div
        role="group"
        aria-label="Products mentioned in this answer"
        className="mt-3 -mx-1 px-1 pb-1 flex gap-3 overflow-x-auto snap-x [scrollbar-width:none]"
      >
        {products.map(p => {
          const stock = stockSummary(p.sizeStock)
          const soldOut = stock === 'Sold out'
          const details = [p.color, p.fit].filter(Boolean).join(' · ')
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setViewProduct(p)}
              className="snap-start shrink-0 w-[210px] text-left rounded-xl bg-carbon p-3.5 shadow-card cursor-pointer border-none hover:bg-obsidian active:scale-[0.99]"
            >
              <span className="block text-xs text-ink-fade mb-1">{p.category}</span>
              <span className="block text-sm font-medium text-ink leading-snug line-clamp-2 mb-1">{p.name}</span>
              {details && <span className="block text-xs text-ink-fade truncate mb-2.5">{details}</span>}
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-sm text-ink num">{formatPrice(p.price)}</span>
                {stock !== '—' && (
                  <span className={`text-xs truncate ${soldOut ? 'text-stamp-red' : 'text-ink-fade'}`}>
                    {soldOut ? 'Sold out' : stock}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      {viewProduct && <ProductDetailModal product={viewProduct} onClose={() => setViewProduct(null)} />}
    </>
  )
}

export default ProductSuggestions
