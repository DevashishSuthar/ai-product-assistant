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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm overflow-hidden bg-card shadow-modal"
        onClick={e => e.stopPropagation()}
      >
        <span className="index-card-rule" aria-hidden="true" />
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
              <p className="text-2xs text-ink-faint mb-0.5">{product.brand}, {product.category}</p>
              <h3 className="font-display text-lg font-semibold text-ink leading-tight">{product.name}</h3>
            </div>
            {product.badge && <Badge variant={product.badge} />}
          </div>

          <p className="text-[13px] text-ink-fade mt-2.5 mb-3">{product.description}</p>

          <div className="rule-dashed border-t border-line pt-2.5 flex items-baseline gap-2 mb-3">
            <span className="font-display text-2xl font-semibold text-ink">{formatPrice(product.price, currency)}</span>
            {product.originalPrice && (
              <>
                <span className="text-sm text-ink-faint line-through">{formatPrice(product.originalPrice, currency)}</span>
                <span className="text-2xs text-stamp-red font-semibold">-{discount}% off</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 mb-4">
            <StarRating rating={product.rating} />
            <span className="text-2xs text-ink-fade">{product.rating} from {product.reviewCount.toLocaleString()} reviews</span>
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" size="md" onClick={onClose} className="flex-1">
              Close
            </Button>
            <button
              className="flex-2 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md text-void border-none cursor-pointer bg-lime hover:bg-lime-hover transition-colors"
            >
              <ShoppingCart size={13} /> Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductModal;