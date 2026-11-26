import { useState } from 'react'
import StarRating from './StarRating'
import Badge from '../shared/Badge'
import { Eye, ShoppingCart, Check } from 'lucide-react'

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

const formatPrice = (n: number, currency: 'INR' | 'USD') => {
  if (currency === 'USD') return '$' + (n / 83).toFixed(2)
  return '₹' + n.toLocaleString('en-IN')
}

const ProductCard = ({ product, onView, onAskAI, currency = 'INR' }: { product: Product; onView: (p: Product) => void; onAskAI?: (p: Product) => void; currency?: 'INR' | 'USD' }) => {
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
    <div className="relative group bg-card rounded-md pt-4 shadow-card transition-transform hover:-translate-y-1">
      <span className="swing-hole" aria-hidden="true" />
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
          <div className="absolute top-2 right-2 bg-stamp-red text-void text-2xs px-2 py-1 rounded-md font-semibold">
            -{discount}%
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3.5">
        <p className="text-2xs text-ink-faint mb-1">{product.brand}, {product.category}</p>
        <p className="text-sm font-semibold text-ink leading-[1.4] mb-2">{product.name}</p>

        {/* Price row */}
        <div className="rule-dashed border-t border-line pt-2 flex items-baseline gap-2 mb-2.5">
          <span className="font-display text-lg font-semibold text-ink">{formatPrice(product.price, currency)}</span>
          {product.originalPrice && (
            <span className="text-2xs text-ink-faint line-through">{formatPrice(product.originalPrice, currency)}</span>
          )}
        </div>

        {/* Rating */}
        <div className="flex items-center gap-1.5 mb-3">
          <StarRating rating={product.rating} />
          <span className="text-2xs text-ink-fade">{product.rating} ({product.reviewCount.toLocaleString()})</span>
        </div>

        {/* CTA buttons */}
        <div className="flex gap-2 flex-col">
          {onAskAI && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onAskAI(product)
              }}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-md bg-lime text-void text-xs font-semibold cursor-pointer hover:bg-lime-hover transition-colors active:scale-95"
            >
              Ask the assistant
            </button>
          )}

          <div className="flex gap-2">
            <button
              onClick={() => onView(product)}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md border border-line bg-paper-thermal text-ink-fade text-2xs font-medium cursor-pointer hover:border-stamp-blue hover:text-stamp-blue transition-colors"
            >
              <Eye size={12} /> View
            </button>
            <button
              onClick={handleAdd}
              className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-2xs font-medium cursor-pointer transition-colors border ${added
                ? 'bg-stamp-green/10 border-stamp-green text-stamp-green'
                : 'bg-paper-thermal border-line text-ink-fade hover:border-stamp-blue hover:text-stamp-blue'
                }`}
            >
              {added ? <><Check size={12} /> Added</> : <><ShoppingCart size={12} /> Add</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductCard;