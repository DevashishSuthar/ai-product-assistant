import type { Product } from '../../types/api'
import { formatPrice, isSoldOut, stockSummary } from '../../lib/utils'
import ProductImage from './ProductImage'

interface ProductCardProps {
  product: Product
  onSelect: (product: Product) => void
  /** Width comes from the parent: a grid cell in the catalog, a fixed width in the chat carousel. */
  className?: string
}

/**
 * One product, image on top and details underneath. Used by the catalog panel and by the
 * suggestions under a chat answer, so both always look the same.
 */
const ProductCard = ({ product: p, onSelect, className = '' }: ProductCardProps) => {
  const soldOut = isSoldOut(p.sizeStock)
  const stock = stockSummary(p.sizeStock)
  const details = [p.color, p.fit].filter(Boolean).join(' · ')

  return (
    <button
      type="button"
      onClick={() => onSelect(p)}
      className={`group flex flex-col overflow-hidden rounded-xl bg-carbon text-left shadow-card cursor-pointer border-none hover:bg-obsidian active:scale-[0.99] ${className}`}
    >
      <div className="relative">
        <ProductImage src={p.images[0]?.thumbUrl} alt="" iconSize={28} className="aspect-[4/5] w-full" />
        {soldOut && (
          <span className="absolute left-2 top-2 rounded-xs bg-black/75 px-1.5 py-0.5 text-2xs font-medium text-stamp-red">
            Sold out
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <span className="block text-2xs text-ink-fade mb-1 truncate">{p.category}</span>
        <span className="block text-sm font-medium text-ink leading-snug line-clamp-2">{p.name}</span>
        {details && <span className="block text-xs text-ink-fade truncate mt-1">{details}</span>}

        <span className="mt-auto flex items-baseline justify-between gap-2 pt-2.5">
          <span className="text-sm text-ink num">{formatPrice(p.price)}</span>
          {stock !== '—' && !soldOut && <span className="min-w-0 text-2xs text-ink-fade truncate">{stock}</span>}
        </span>
      </div>
    </button>
  )
}

export default ProductCard;