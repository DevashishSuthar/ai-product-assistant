import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Star, X } from 'lucide-react'

import { IMAGE_ACCEPT, MAX_IMAGE_MB, type ImageItem } from '../../lib/images'
import ProductImage from '../product/ProductImage'

interface ProductImagesFieldProps {
  items: ImageItem[]
  max: number
  onAdd: (files: File[]) => void
  onRemove: (key: string) => void
  onMakeMain: (key: string) => void
  /** True while any image request is running; every control is disabled so requests never overlap. */
  busy?: boolean
  /** Key of the tile currently being changed (shows a spinner on it). */
  busyKey?: string | null
  /** Progress or error text shown under the grid. */
  message?: string | null
  messageIsError?: boolean
  hint?: string
}

const tileButton =
  'flex items-center justify-center w-6 h-6 rounded-md border-none bg-black/70 text-white hover:bg-black cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

/** Thumbnail grid with add / remove / "make main". Purely presentational: the form owns the data. */
const ProductImagesField = ({
  items,
  max,
  onAdd,
  onRemove,
  onMakeMain,
  busy = false,
  busyKey = null,
  message,
  messageIsError = false,
  hint,
}: ProductImagesFieldProps) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const full = items.length >= max

  const pick = (list: FileList | null) => {
    const files = Array.from(list ?? [])
    // Clearing the value lets the same file be picked again after removing it
    if (inputRef.current) inputRef.current.value = ''
    if (files.length) onAdd(files)
  }

  return (
    <fieldset
      className="flex flex-col gap-2 border-0 p-0 m-0 min-w-0"
      onDragOver={e => {
        if (busy || full) return
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => {
        e.preventDefault()
        setDragging(false)
        if (!busy && !full) pick(e.dataTransfer.files)
      }}
    >
      <legend className="text-2xs font-medium text-ink-fade mb-1.5">
        Images <span className="text-ink-faint">({items.length}/{max})</span>
      </legend>

      <ul className={`grid grid-cols-4 gap-2 list-none p-0 m-0 rounded-md ${dragging ? 'outline outline-dashed outline-ink-faint outline-offset-2' : ''}`}>
        {items.map((item, i) => (
          <li key={item.key} className="group relative">
            <ProductImage src={item.src} alt="" className="aspect-[4/5] w-full rounded-md border border-line" />

            {i === 0 && (
              <span className="absolute left-1 top-1 rounded-sm bg-lime px-1.5 py-0.5 text-2xs font-semibold text-void">
                Main
              </span>
            )}

            {busyKey === item.key && (
              <div className="absolute inset-0 flex items-center justify-center rounded-md bg-black/50">
                <Loader2 size={16} className="animate-spin text-white" aria-label="Working" />
              </div>
            )}

            <div className="absolute right-1 top-1 flex flex-col gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => onRemove(item.key)}
                disabled={busy}
                aria-label={`Remove image ${i + 1}`}
                className={tileButton}
              >
                <X size={13} aria-hidden="true" />
              </button>
              {i !== 0 && (
                <button
                  type="button"
                  onClick={() => onMakeMain(item.key)}
                  disabled={busy}
                  aria-label={`Make image ${i + 1} the main image`}
                  title="Make main image"
                  className={tileButton}
                >
                  <Star size={12} aria-hidden="true" />
                </button>
              )}
            </div>
          </li>
        ))}

        {!full && (
          <li>
            <label
              className={`flex aspect-[4/5] w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-ink-faint text-ink-fade text-2xs text-center transition-colors focus-within:border-ink ${
                busy ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-ink hover:text-ink'
              }`}
            >
              <ImagePlus size={18} aria-hidden="true" />
              Add
              <input
                ref={inputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                multiple
                disabled={busy}
                onChange={e => pick(e.target.files)}
                className="sr-only"
                aria-label="Add product images"
              />
            </label>
          </li>
        )}
      </ul>

      {message ? (
        <p role={messageIsError ? 'alert' : 'status'} className={`text-2xs ${messageIsError ? 'text-stamp-red' : 'text-ink-fade'}`}>
          {message}
        </p>
      ) : (
        <p className="text-2xs text-ink-faint">
          {hint ?? `JPEG, PNG, WebP or AVIF, up to ${MAX_IMAGE_MB} MB each. The first image is the main one.`}
        </p>
      )}
    </fieldset>
  )
}

export default ProductImagesField;