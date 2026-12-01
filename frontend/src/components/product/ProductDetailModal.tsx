import { useEffect } from 'react'
import type { Product } from '../../types/api'
import { inStockSizes } from '../../lib/stock'
import { formatPrice } from '../../lib/currency'

/** Product details dialog, shared by the catalog panel and the product cards inside the chat. */
const ProductDetailModal = ({ product, onClose }: { product: Product; onClose: () => void }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const sizes = inStockSizes(product.sizeStock)
  const tracksStock = Object.keys(product.sizeStock ?? {}).length > 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        className="scale-in relative w-full max-w-sm rounded-xl bg-carbon p-6 shadow-modal"
        onClick={e => e.stopPropagation()}
      >
        <p className="text-xs text-ink-fade mb-1">{product.category}</p>
        <h3 className="text-lg font-semibold text-ink leading-tight tracking-[-0.02em] mb-2.5">{product.name}</h3>
        <p className="text-sm text-ink-fade leading-relaxed mb-3">{product.description}</p>
        {[product.color, product.fit, product.material].some(Boolean) && (
          <p className="text-xs text-ink-fade mb-1.5">
            {[product.color, product.fit, product.material].filter(Boolean).join(' · ')}
          </p>
        )}
        {tracksStock && (
          <p className="text-xs text-ink-fade mb-5">
            {sizes.length ? `Sizes in stock: ${sizes.join(', ')}` : 'Sold out'}
          </p>
        )}
        <p className="text-2xl text-ink num mb-5">{formatPrice(product.price)}</p>
        <button
          autoFocus
          className="w-full py-2.5 text-sm font-medium rounded-md text-void border-none cursor-pointer bg-lime hover:bg-lime-hover"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>
  )
}

export default ProductDetailModal
