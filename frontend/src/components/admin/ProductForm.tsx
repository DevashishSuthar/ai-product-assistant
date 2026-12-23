import { useCallback, useEffect, type ComponentProps } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { ApiError } from '../../lib/http-client'
import { MAX_IMAGES } from '../../lib/images'
import { getErrorMessage } from '../../lib/utils'
import { CATEGORIES, FITS } from '../../constants/catalog'
import { EMPTY_PRODUCT_FORM, formValuesToPayload, productToFormValues } from '../../lib/productForm'
import { productFormSchema, type ProductFormValues } from '../../schemas/product'
import { useProductImages } from '../../hooks/useProductImages'
import type { Product, ProductInput } from '../../types/api'
import Button from '../shared/Button'
import { Field, inputClass } from '../shared/FormField'
import Modal from '../shared/Modal'
import ProductImagesField from './ProductImagesField'
import SizeStockFields from './SizeStockFields'

type TextField = 'sku' | 'name' | 'category' | 'description' | 'price' | 'color' | 'fit' | 'material'

/** The shared Field with this dialog's id prefix filled in. */
const FormField = (props: Omit<ComponentProps<typeof Field>, 'idPrefix'>) => <Field idPrefix="pf" {...props} />

interface ProductFormProps {
  mode: 'create' | 'edit'
  product?: Product | null
  /**
   * Should reject on failure. An ApiError with a `field` is shown under that field.
   * `newImages` are the files picked while creating; the parent uploads them once the product exists.
   */
  onSubmit: (payload: ProductInput, newImages: File[]) => Promise<void>
  /** Edit mode changes images immediately (not on Save); this reports the updated product. */
  onProductChanged?: (product: Product) => void
  /** Shown at the top of the dialog, e.g. when a new product was saved but some images failed. */
  notice?: string | null
  onClose: () => void
}

const ProductForm = ({ mode, product, onSubmit, onProductChanged, notice, onClose }: ProductFormProps) => {
  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    getValues,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: product ? productToFormValues(product) : EMPTY_PRODUCT_FORM,
    mode: 'onTouched',
  })

  const images = useProductImages({ mode, product, onProductChanged })

  const requestClose = useCallback(() => {
    if (isSubmitting || images.busy) return
    if ((isDirty || images.stagedFiles.length > 0) && !window.confirm('Discard your changes?')) return
    onClose()
  }, [isSubmitting, images.busy, images.stagedFiles.length, isDirty, onClose])

  // Focus the first field. Escape / Tab trapping / returning focus live in <Modal>.
  useEffect(() => {
    setFocus(mode === 'create' ? 'sku' : 'name')
  }, [mode, setFocus])

  const submit = handleSubmit(async values => {
    try {
      await onSubmit(formValuesToPayload(values), images.stagedFiles)
    } catch (e) {
      if (e instanceof ApiError && e.field && e.field in values) {
        const field = e.field as keyof ProductFormValues
        setError(field, { type: 'server', message: e.message })
        setFocus(field)
      } else {
        setError('root.server', {
          type: 'server',
          message: getErrorMessage(e, 'Could not save the product. Try again.'),
        })
      }
    }
  })

  const text = (name: TextField) => {
    const invalid = Boolean(errors[name])
    return {
      id: `pf-${name}`,
      'aria-invalid': invalid || undefined,
      'aria-describedby': invalid ? `pf-${name}-error` : undefined,
      className: inputClass(invalid),
      ...register(name),
    }
  }

  return (
    <Modal onClose={requestClose} labelledBy="pf-title" className="max-w-lg p-6">
      <h3 id="pf-title" className="text-lg font-semibold text-ink mb-5">
        {mode === 'create' ? 'New product' : 'Edit product'}
      </h3>

      {notice && (
        <p role="alert" className="mb-4 text-xs text-stamp-red">
          {notice}
        </p>
      )}

      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField id="sku" label="SKU *" error={errors.sku?.message} hint="Unique, no spaces">
            <input {...text('sku')} autoComplete="off" placeholder="e.g. TEE-007" />
          </FormField>
          <FormField id="price" label="Price (₹, whole rupees) *" error={errors.price?.message}>
            <input {...text('price')} inputMode="numeric" autoComplete="off" placeholder="e.g. 1999" />
          </FormField>
        </div>

        <FormField id="name" label="Name *" error={errors.name?.message}>
          <input {...text('name')} autoComplete="off" placeholder="e.g. Heavyweight Boxy Tee - Black" />
        </FormField>

        <FormField id="category" label="Category *" error={errors.category?.message}>
          <input {...text('category')} list="category-options" autoComplete="off" placeholder="e.g. Hoodies & Sweatshirts" />
        </FormField>

        <FormField id="description" label="Description *" error={errors.description?.message}>
          <textarea {...text('description')} rows={3} placeholder="Fabric, cut, how it wears, what to pair it with…" />
        </FormField>

        <div className="grid grid-cols-2 gap-4">
          <FormField id="color" label="Colour" error={errors.color?.message}>
            <input {...text('color')} autoComplete="off" placeholder="e.g. Black" />
          </FormField>
          <FormField id="fit" label="Fit" error={errors.fit?.message}>
            <input {...text('fit')} list="fit-options" autoComplete="off" placeholder="e.g. Oversized" />
          </FormField>
        </div>

        <FormField id="material" label="Material" error={errors.material?.message}>
          <input {...text('material')} autoComplete="off" placeholder="e.g. 100% cotton, 240 GSM" />
        </FormField>

        <ProductImagesField
          items={images.items}
          max={MAX_IMAGES}
          onAdd={images.add}
          onRemove={images.remove}
          onMakeMain={images.makeMain}
          busy={images.busy || isSubmitting}
          busyKey={images.busyKey}
          message={images.message?.text}
          messageIsError={images.message?.error}
          hint={mode === 'create' ? 'Images upload when you save the product. The first image is the main one.' : undefined}
        />

        <SizeStockFields control={control} register={register} getValues={getValues} errors={errors} />

        <FormField id="status" label="Status">
          <select {...register('status')} id="pf-status" className={inputClass(false)}>
            <option value="active" className="bg-card">Active (visible in store and chat)</option>
            <option value="draft" className="bg-card">Draft (hidden)</option>
          </select>
        </FormField>

        <datalist id="category-options">
          {CATEGORIES.map(c => <option key={c} value={c} />)}
        </datalist>
        <datalist id="fit-options">
          {FITS.map(f => <option key={f} value={f} />)}
        </datalist>

        {errors.root?.server?.message && (
          <p role="alert" className="text-xs text-stamp-red">
            {errors.root.server.message}
          </p>
        )}

        <div className="flex gap-2 mt-2 justify-end">
          <Button type="button" variant="ghost" size="md" onClick={requestClose}>Cancel</Button>
          <Button type="submit" variant="primary" size="md" disabled={isSubmitting || images.busy}>
            {isSubmitting ? 'Saving…' : mode === 'create' ? 'Create product' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default ProductForm;