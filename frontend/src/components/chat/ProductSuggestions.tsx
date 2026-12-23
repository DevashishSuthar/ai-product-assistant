import { useState } from 'react'
import type { MessageSource } from '../../types'
import type { Product } from '../../types/api'
import { useCatalog } from '../../context/catalog'
import { mentionedProductIds } from '../../lib/mentions'
import ProductCard from '../product/ProductCard'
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
        {products.map(p => (
          <ProductCard key={p.id} product={p} onSelect={setViewProduct} className="snap-start shrink-0 w-[168px]" />
        ))}
      </div>

      {viewProduct && <ProductDetailModal product={viewProduct} onClose={() => setViewProduct(null)} />}
    </>
  )
}

export default ProductSuggestions;