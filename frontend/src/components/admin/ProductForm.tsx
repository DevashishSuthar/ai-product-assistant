import { useCallback, useEffect, useRef } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, X } from 'lucide-react'

import { ApiError } from '../../lib/http-client'
import { CATEGORIES, FITS, SIZE_PRESETS } from '../../constants/catalog'
import { EMPTY_PRODUCT_FORM, formValuesToPayload, productToFormValues } from '../../lib/productForm'
import { MAX_SIZES, productFormSchema, type ProductFormValues } from '../../schemas/product'
import type { Product, ProductInput } from '../../types/api'

type TextField = 'sku' | 'name' | 'category' | 'description' | 'price' | 'color' | 'fit' | 'material'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

const inputClass = (invalid: boolean) =>
  `w-full px-0 py-1.5 bg-transparent border-0 border-b ${
    invalid ? 'border-stamp-red' : 'border-ink-faint focus:border-ink'
  } rounded-none text-sm text-ink placeholder-ink-faint outline-none transition-colors`

const Field = ({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  children: React.ReactNode
}) => (
  <div className="flex flex-col gap-1">
    <label htmlFor={`pf-${id}`} className="text-2xs font-medium text-ink-fade">
      {label}
    </label>
    {children}
    {error ? (
      <p id={`pf-${id}-error`} className="text-2xs text-stamp-red">
        {error}
      </p>
    ) : hint ? (
      <p className="text-2xs text-ink-faint">{hint}</p>
    ) : null}
  </div>
)

interface ProductFormProps {
  mode: 'create' | 'edit'
  product?: Product | null
  /** Should reject on failure. An ApiError with a `field` is shown under that field. */
  onSubmit: (payload: ProductInput) => Promise<void>
  onClose: () => void
}

const ProductForm = ({ mode, product, onSubmit, onClose }: ProductFormProps) => {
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
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'sizes' })

  const dialogRef = useRef<HTMLDivElement>(null)

  const requestClose = useCallback(() => {
    if (isSubmitting) return
    if (isDirty && !window.confirm('Discard your changes?')) return
    onClose()
  }, [isSubmitting, isDirty, onClose])

  // Focus the first field, and hand focus back to whatever opened the dialog when it closes
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    setFocus(mode === 'create' ? 'sku' : 'name')
    return () => opener?.focus?.()
  }, [mode, setFocus])

  // Escape closes; Tab stays inside the dialog
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        requestClose()
        return
      }
      const dialog = dialogRef.current
      if (e.key !== 'Tab' || !dialog) return
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (!dialog.contains(active)) {
        e.preventDefault()
        first.focus()
      } else if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [requestClose])

  const submit = handleSubmit(async values => {
    try {
      await onSubmit(formValuesToPayload(values))
    } catch (e) {
      if (e instanceof ApiError && e.field && e.field in values) {
        const field = e.field as keyof ProductFormValues
        setError(field, { type: 'server', message: e.message })
        setFocus(field)
      } else {
        setError('root.server', {
          type: 'server',
          message: e instanceof Error ? e.message : 'Could not save the product. Try again.',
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

  // Switching preset keeps quantities for sizes that exist in both sets
  const applyPreset = (sizes: string[]) => {
    const current = new Map(getValues('sizes').map(r => [r.size.trim(), r.qty] as const))
    replace(sizes.map(size => ({ size, qty: current.get(size) ?? '0' })))
  }

  const sizesError = errors.sizes as unknown as { message?: string; root?: { message?: string } } | undefined
  const sizesMessage = sizesError?.root?.message ?? sizesError?.message

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={requestClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pf-title"
        className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-card shadow-modal p-6"
      >
        <span className="index-card-rule" aria-hidden="true" />
        <h3 id="pf-title" className="font-display text-lg font-semibold text-ink mb-5">
          {mode === 'create' ? 'Product Entry' : 'Edit Entry'}
        </h3>

        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <Field id="sku" label="SKU *" error={errors.sku?.message} hint="Unique, no spaces">
              <input {...text('sku')} autoComplete="off" placeholder="e.g. TEE-007" />
            </Field>
            <Field id="price" label="Price (₹, whole rupees) *" error={errors.price?.message}>
              <input {...text('price')} inputMode="numeric" autoComplete="off" placeholder="e.g. 1999" />
            </Field>
          </div>

          <Field id="name" label="Name *" error={errors.name?.message}>
            <input {...text('name')} autoComplete="off" placeholder="e.g. Heavyweight Boxy Tee - Black" />
          </Field>

          <Field id="category" label="Category *" error={errors.category?.message}>
            <input {...text('category')} list="category-options" autoComplete="off" placeholder="e.g. Hoodies & Sweatshirts" />
          </Field>

          <Field id="description" label="Description *" error={errors.description?.message}>
            <textarea {...text('description')} rows={3} placeholder="Fabric, cut, how it wears, what to pair it with…" />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field id="color" label="Colour" error={errors.color?.message}>
              <input {...text('color')} autoComplete="off" placeholder="e.g. Black" />
            </Field>
            <Field id="fit" label="Fit" error={errors.fit?.message}>
              <input {...text('fit')} list="fit-options" autoComplete="off" placeholder="e.g. Oversized" />
            </Field>
          </div>

          <Field id="material" label="Material" error={errors.material?.message}>
            <input {...text('material')} autoComplete="off" placeholder="e.g. 100% cotton, 240 GSM" />
          </Field>

          <fieldset className="flex flex-col gap-2 border-0 p-0 m-0 min-w-0">
            <legend className="text-2xs font-medium text-ink-fade mb-1.5">Sizes &amp; stock</legend>

            <div className="flex flex-wrap items-center gap-1.5">
              {SIZE_PRESETS.map(p => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p.sizes)}
                  className="px-2 py-1 text-2xs rounded-md border border-line bg-transparent text-ink-fade hover:text-ink hover:border-ink-faint cursor-pointer transition-colors"
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => append({ size: '', qty: '0' })}
                disabled={fields.length >= MAX_SIZES}
                className="flex items-center gap-1 px-2 py-1 text-2xs rounded-md border border-line bg-transparent text-ink-fade hover:text-ink hover:border-ink-faint cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus size={11} aria-hidden="true" /> Add size
              </button>
              {fields.length > 0 && (
                <button
                  type="button"
                  onClick={() => replace([])}
                  className="px-2 py-1 text-2xs rounded-md border-none bg-transparent text-ink-faint hover:text-stamp-red cursor-pointer transition-colors"
                >
                  Clear
                </button>
              )}
            </div>

            {fields.length === 0 ? (
              <p className="text-2xs text-ink-faint">Pick a size set or add sizes to track stock. Leave empty if you don't track sizes.</p>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-[1fr_1fr_auto] gap-3 text-2xs text-ink-faint">
                  <span>Size</span>
                  <span>In stock</span>
                  <span className="w-6" />
                </div>
                {fields.map((field, i) => {
                  const rowErrors = errors.sizes?.[i]
                  return (
                    <div key={field.id} className="grid grid-cols-[1fr_1fr_auto] gap-3 items-start">
                      <div className="flex flex-col gap-0.5">
                        <input
                          {...register(`sizes.${i}.size`)}
                          aria-label={`Size, row ${i + 1}`}
                          aria-invalid={rowErrors?.size ? true : undefined}
                          autoComplete="off"
                          placeholder="e.g. M"
                          className={inputClass(Boolean(rowErrors?.size))}
                        />
                        {rowErrors?.size && <p className="text-2xs text-stamp-red">{rowErrors.size.message}</p>}
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <input
                          {...register(`sizes.${i}.qty`)}
                          aria-label={`Stock for ${field.size || `row ${i + 1}`}`}
                          aria-invalid={rowErrors?.qty ? true : undefined}
                          inputMode="numeric"
                          autoComplete="off"
                          className={inputClass(Boolean(rowErrors?.qty))}
                        />
                        {rowErrors?.qty && <p className="text-2xs text-stamp-red">{rowErrors.qty.message}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(i)}
                        aria-label={`Remove ${field.size || `row ${i + 1}`}`}
                        className="mt-1 flex items-center justify-center w-6 h-6 rounded-md border-none bg-transparent text-ink-faint hover:text-stamp-red cursor-pointer"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
            {sizesMessage && <p className="text-2xs text-stamp-red">{sizesMessage}</p>}
          </fieldset>

          <Field id="status" label="Status">
            <select {...register('status')} id="pf-status" className={inputClass(false)}>
              <option value="active" className="bg-card">Active (visible in store and chat)</option>
              <option value="draft" className="bg-card">Draft (hidden)</option>
            </select>
          </Field>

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
            <button
              type="button"
              onClick={requestClose}
              className="px-4 py-2 text-xs font-semibold font-display text-ink border border-smoke bg-transparent hover:bg-ink/5 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold font-display text-void bg-lime hover:bg-lime-hover disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
            >
              {isSubmitting ? 'Saving…' : mode === 'create' ? 'File It' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ProductForm
