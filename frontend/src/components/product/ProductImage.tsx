import { useState } from 'react'
import { Shirt } from 'lucide-react'

interface ProductImageProps {
  /** Image URL. Missing or broken URLs show a placeholder instead of a broken-image icon. */
  src?: string | null
  /** Use "" when the product name is already read out next to the image. */
  alt: string
  /** Size and shape come from the caller (width + aspect ratio), e.g. "w-full aspect-[4/5] rounded-lg". */
  className?: string
  /** Above-the-fold images (the detail modal) skip lazy loading. */
  eager?: boolean
  iconSize?: number
}

const ProductImage = ({ src, alt, className = '', eager = false, iconSize = 22 }: ProductImageProps) => {
  // Remember WHICH url failed, so a new url (after an upload) is tried again
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(src) && failedSrc !== src

  return (
    <div className={`relative overflow-hidden bg-white/5 ${className}`}>
      {showImage ? (
        <img
          src={src as string}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailedSrc(src as string)}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-ink-faint" aria-hidden="true">
          <Shirt size={iconSize} />
        </div>
      )}
    </div>
  )
}

export default ProductImage;