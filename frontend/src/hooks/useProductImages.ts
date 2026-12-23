import { useEffect, useRef, useState } from 'react'
import { MAX_IMAGES, validateImageFile, type ImageItem } from '../lib/images'
import { getErrorMessage } from '../lib/utils'
import { productService } from '../services/product'
import type { Product, ProductImage } from '../types/api'

/** A file picked in create mode, waiting for the product to exist before it can be uploaded. */
interface StagedImage {
  id: string
  file: File
  preview: string
}

interface Options {
  mode: 'create' | 'edit'
  product?: Product | null
  /** Edit mode saves image changes immediately; this reports the updated product. */
  onProductChanged?: (product: Product) => void
}

/**
 * Image handling for the product dialog.
 * Create mode: files are staged locally and uploaded after the product is saved.
 * Edit mode: every change goes to the server right away and does not wait for "Save Changes".
 */
export const useProductImages = ({ mode, product, onProductChanged }: Options) => {
  const [serverImages, setServerImages] = useState<ProductImage[]>(product?.images ?? [])
  const [staged, setStaged] = useState<StagedImage[]>([])
  const [busy, setBusy] = useState(false)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)
  const stagedRef = useRef(staged)
  const nextStagedId = useRef(0)

  useEffect(() => {
    stagedRef.current = staged
  }, [staged])

  // Free the preview blobs when the dialog closes
  useEffect(() => () => stagedRef.current.forEach(s => URL.revokeObjectURL(s.preview)), [])

  const items: ImageItem[] =
    mode === 'create'
      ? staged.map(s => ({ key: s.id, src: s.preview }))
      : serverImages.map(img => ({ key: img.id, src: img.thumbUrl }))

  const reportError = (text: string) => setMessage({ text, error: true })

  /** Runs one server request that returns the updated product, with the shared busy / error handling. */
  const runOnServer = async (key: string, request: () => Promise<Product>, failure: string) => {
    setBusy(true)
    setBusyKey(key)
    try {
      const updated = await request()
      setServerImages(updated.images)
      onProductChanged?.(updated)
    } catch (e) {
      reportError(getErrorMessage(e, failure))
    } finally {
      setBusy(false)
      setBusyKey(null)
    }
  }

  const add = async (files: File[]) => {
    setMessage(null)
    const problems: string[] = []
    let valid: File[] = []
    for (const file of files) {
      const problem = validateImageFile(file)
      if (problem) problems.push(`${file.name}: ${problem}`)
      else valid.push(file)
    }

    const room = MAX_IMAGES - items.length
    if (valid.length > room) {
      problems.push(`Only ${MAX_IMAGES} images per product, so ${valid.length - room} file(s) were skipped`)
      valid = valid.slice(0, Math.max(room, 0))
    }

    if (mode === 'create') {
      setStaged(prev => [
        ...prev,
        ...valid.map(file => ({ id: `new-${nextStagedId.current++}`, file, preview: URL.createObjectURL(file) })),
      ])
      if (problems.length) reportError(problems.join('. '))
      return
    }

    if (!product || valid.length === 0) {
      if (problems.length) reportError(problems.join('. '))
      return
    }

    setBusy(true)
    let latest: Product | null = null
    for (let i = 0; i < valid.length; i++) {
      setMessage({ text: `Uploading ${i + 1} of ${valid.length}…`, error: false })
      try {
        latest = await productService.uploadImage(product.id, valid[i])
        setServerImages(latest.images)
      } catch (e) {
        problems.push(`${valid[i].name}: ${getErrorMessage(e, 'upload failed')}`)
      }
    }
    setBusy(false)
    setMessage(problems.length ? { text: problems.join('. '), error: true } : null)
    if (latest) onProductChanged?.(latest)
  }

  const remove = async (key: string) => {
    setMessage(null)
    if (mode === 'create') {
      const target = staged.find(s => s.id === key)
      if (target) URL.revokeObjectURL(target.preview)
      setStaged(prev => prev.filter(s => s.id !== key))
      return
    }
    if (!product || !window.confirm('Remove this image?')) return
    await runOnServer(key, () => productService.deleteImage(product.id, key), 'Could not remove the image')
  }

  const makeMain = async (key: string) => {
    setMessage(null)
    if (mode === 'create') {
      setStaged(prev => {
        const target = prev.find(s => s.id === key)
        return target ? [target, ...prev.filter(s => s.id !== key)] : prev
      })
      return
    }
    if (!product) return
    const order = [key, ...serverImages.filter(img => img.id !== key).map(img => img.id)]
    await runOnServer(key, () => productService.reorderImages(product.id, order), 'Could not change the main image')
  }

  return {
    items,
    busy,
    busyKey,
    message,
    add,
    remove,
    makeMain,
    /** Files waiting to be uploaded once the product has been created. */
    stagedFiles: staged.map(s => s.file),
  }
}
