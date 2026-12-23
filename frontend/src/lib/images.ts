/** Mirrors the server limits (MAX_IMAGE_MB / MAX_IMAGES_PER_PRODUCT in the backend env). The server stays the authority. */
export const MAX_IMAGE_MB = 5
export const MAX_IMAGES = 6

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/avif'

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|avif)$/i

/** Quick checks before uploading, to give instant feedback. Returns an error message or null. */
export const validateImageFile = (file: File): string | null => {
  // Some systems report no type for .avif, so fall back to the extension
  const typeOk = ALLOWED_TYPES.has(file.type) || (!file.type && ALLOWED_EXTENSIONS.test(file.name))
  if (!typeOk) return 'use a JPEG, PNG, WebP or AVIF image'
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `larger than ${MAX_IMAGE_MB} MB`
  if (file.size === 0) return 'the file is empty'
  return null
}

/** One tile in the product image grid: a stored image, or a file picked but not uploaded yet. */
export interface ImageItem {
  /** Stable id: the server image id, or a local id for a file that is not uploaded yet. */
  key: string
  src: string
}