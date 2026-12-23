import { useState } from 'react'
import type { Product } from '../../types/api'
import { formatPrice, inStockSizes, tracksStock } from '../../lib/utils'
import Button from '../shared/Button'
import Modal from '../shared/Modal'
import ProductImage from './ProductImage'

/** Product details dialog, shared by the catalog panel and the product cards inside the chat. */
const ProductDetailModal = ({ product, onClose }: { product: Product; onClose: () => void }) => {
  const [selected, setSelected] = useState(0)
  const images = product.images ?? []
  const activeIndex = Math.min(selected, Math.max(images.length - 1, 0))
  const sizes = inStockSizes(product.sizeStock)
  const attributes = [product.color, product.fit, product.material].filter(Boolean).join(' · ')

  return (
    <Modal onClose={onClose} label={product.name} className="max-w-sm p-6">
      {images.length > 0 && (
        <div className="mb-4">
          <ProductImage
            src={images[activeIndex].url}
            alt={[product.name, product.color].filter(Boolean).join(', ')}
            eager
            className="aspect-[4/5] max-h-[50vh] w-full rounded-lg"
          />
          {images.length > 1 && (
            <div role="group" aria-label="Product images" className="mt-2 flex gap-2 overflow-x-auto [scrollbar-width:none]">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-label={`Show image ${i + 1} of ${images.length}`}
                  aria-current={i === activeIndex}
                  className={`shrink-0 w-12 overflow-hidden rounded-md border-2 bg-transparent p-0 cursor-pointer ${i === activeIndex ? 'border-lime' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                >
                  <ProductImage src={img.thumbUrl} alt="" className="aspect-[4/5] w-full" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-ink-fade mb-1">{product.category}</p>
      <h3 className="text-lg font-semibold text-ink leading-tight tracking-[-0.02em] mb-2.5">{product.name}</h3>
      <p className="text-sm text-ink-fade leading-relaxed mb-3">{product.description}</p>
      {attributes && <p className="text-xs text-ink-fade mb-1.5">{attributes}</p>}
      {tracksStock(product.sizeStock) && (
        <p className="text-xs text-ink-fade mb-5">
          {sizes.length ? `Sizes in stock: ${sizes.join(', ')}` : 'Sold out'}
        </p>
      )}
      <p className="text-2xl text-ink num mb-5">{formatPrice(product.price)}</p>
      <Button variant="primary" size="md" autoFocus onClick={onClose} className="w-full py-2.5 text-sm">
        Close
      </Button>
    </Modal>
  )
}

export default ProductDetailModal;