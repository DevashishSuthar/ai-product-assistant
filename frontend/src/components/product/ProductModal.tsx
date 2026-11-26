import StarRating from './StarRating'

interface Product {
  id: string
  name: string
  brand: string
  category: string
  price: number
  originalPrice?: number
  rating: number
  reviewCount: number
  badge?: 'bestseller' | 'new' | 'sale' | 'top-rated'
  gradientFrom: string
  gradientTo: string
  emoji: string
  description: string
  tags: string[]
}
import Badge from '../shared/Badge'
import Button from '../shared/Button'
import { ShoppingCart } from 'lucide-react'

const formatPrice = (n: number, currency: 'INR' | 'USD') => {
  if (currency === 'USD') return '$' + (n / 83).toFixed(2)
  return '₹' + n.toLocaleString('en-IN')
}

const ProductModal = ({ product, onClose, currency = 'INR' }: { product: Product; onClose: () => void; currency?: 'INR' | 'USD' }) => {
  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm overflow-hidden bg-surface-overlay border border-border-muted rounded-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Image area */}
        <div
          className="flex items-center justify-center text-6xl h-35"
          style={{ background: `linear-gradient(135deg, ${product.gradientFrom}, ${product.gradientTo})` }}
        >
          {product.emoji}
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div>
              <p className="text-[11px] text-text-subtle mb-0.5">{product.brand} · {product.category}</p>
              <h3 className="text-[17px] font-bold text-text-primary leading-[1.3]">{product.name}</h3>
            </div>
            {product.badge && <Badge variant={product.badge} />}
          </div>

          <p className="text-[13px] text-text-dim mt-2.5 mb-3">{product.description}</p>

          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-[22px] font-bold text-text-primary">{formatPrice(product.price, currency)}</span>
            {product.originalPrice && (
              <>
                <span className="text-sm text-text-subtle line-through">{formatPrice(product.originalPrice, currency)}</span>
                <span className="text-xs text-red-500 font-semibold">-{discount}% off</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 mb-4">
            <StarRating rating={product.rating} />
            <span className="text-xs text-text-muted">{product.rating} · {product.reviewCount.toLocaleString()} reviews</span>
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" size="md" onClick={onClose} className="flex-1">
              Close
            </Button>
            <button
              className="flex-2 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg text-white border-none cursor-pointer bg-accent-blue hover:bg-accent-hover transition-colors"
            >
              <ShoppingCart size={13} /> Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductModal
