import { useState } from 'react'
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
import { Eye, ShoppingCart, Check } from 'lucide-react'

const formatPrice = (n: number, currency: 'INR' | 'USD') => {
  if (currency === 'USD') return '$' + (n / 83).toFixed(2)
  return '₹' + n.toLocaleString('en-IN')
}

const ProductCard = ({ product, onView, currency = 'INR' }: { product: Product; onView: (p: Product) => void; currency?: 'INR' | 'USD' }) => {
  const [added, setAdded] = useState(false)

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation()
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : null

  return (
    <div className="bg-surface-overlay border border-border-default rounded-card overflow-hidden transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-0.5 hover:shadow-card hover:border-accent-blue">
      {/* Image area */}
      <div
        className="relative flex items-center justify-center h-24"
        style={{ background: `linear-gradient(135deg, ${product.gradientFrom}, ${product.gradientTo})` }}
      >
        <span className="text-4xl">{product.emoji}</span>
        <div className="absolute top-2 left-2">
          {product.badge && <Badge variant={product.badge} />}
        </div>
        {discount && (
          <div className="absolute top-2 right-2 bg-red-500/13 text-red-500 border border-red-500/25 text-[10px] px-1.5 py-0.5 rounded-full font-bold">
            -{discount}%
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3">
        <p className="text-[11px] text-text-subtle mb-0.5">{product.brand} · {product.category}</p>
        <p className="text-[13px] font-semibold text-text-bright leading-[1.35] mb-1.5">{product.name}</p>

        {/* Price row */}
        <div className="flex items-baseline gap-2 mb-2">
          <span className="text-base font-bold text-text-primary">{formatPrice(product.price, currency)}</span>
          {product.originalPrice && (
            <span className="text-xs text-text-subtle line-through">{formatPrice(product.originalPrice, currency)}</span>
          )}
        </div>

        {/* Rating */}
        <div className="flex items-center gap-1.5 mb-3">
          <StarRating rating={product.rating} />
          <span className="text-[11px] text-text-muted">{product.rating} ({product.reviewCount.toLocaleString()})</span>
        </div>

        {/* CTA buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => onView(product)}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border border-border-muted bg-surface-elevated text-text-secondary text-xs font-medium cursor-pointer hover:border-accent-border hover:text-accent-blue-light transition-all"
          >
            <Eye size={12} /> View
          </button>
          <button
            onClick={handleAdd}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all border ${
              added
                ? 'bg-green-500/15 border-green-500/40 text-green-300'
                : 'bg-accent-blue-subtle border-accent-border text-accent-blue-light'
            }`}
          >
            {added ? <><Check size={12} /> Added</> : <><ShoppingCart size={12} /> Add to Cart</>}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProductCard
