import { useFieldArray, type Control, type FieldErrors, type UseFormGetValues, type UseFormRegister } from 'react-hook-form'
import { Plus, X } from 'lucide-react'

import { SIZE_PRESETS } from '../../constants/catalog'
import { MAX_SIZES, type ProductFormValues } from '../../schemas/product'
import { inputClass } from '../shared/FormField'

interface SizeStockFieldsProps {
  control: Control<ProductFormValues>
  register: UseFormRegister<ProductFormValues>
  getValues: UseFormGetValues<ProductFormValues>
  errors: FieldErrors<ProductFormValues>
}

const chipButton =
  'px-2 py-1 text-2xs rounded-md border border-line bg-transparent text-ink-fade hover:text-ink hover:border-ink-faint cursor-pointer transition-colors'

/** "Sizes & stock" section of the product form: preset sets plus one size/quantity row per size. */
const SizeStockFields = ({ control, register, getValues, errors }: SizeStockFieldsProps) => {
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'sizes' })

  // Switching preset keeps quantities for sizes that exist in both sets
  const applyPreset = (sizes: string[]) => {
    const current = new Map(getValues('sizes').map(r => [r.size.trim(), r.qty] as const))
    replace(sizes.map(size => ({ size, qty: current.get(size) ?? '0' })))
  }

  const sizesError = errors.sizes as unknown as { message?: string; root?: { message?: string } } | undefined
  const sizesMessage = sizesError?.root?.message ?? sizesError?.message

  return (
    <fieldset className="flex flex-col gap-2 border-0 p-0 m-0 min-w-0">
      <legend className="text-2xs font-medium text-ink-fade mb-1.5">Sizes &amp; stock</legend>

      <div className="flex flex-wrap items-center gap-1.5">
        {SIZE_PRESETS.map(p => (
          <button key={p.label} type="button" onClick={() => applyPreset(p.sizes)} className={chipButton}>
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => append({ size: '', qty: '0' })}
          disabled={fields.length >= MAX_SIZES}
          className={`flex items-center gap-1 ${chipButton} disabled:opacity-50 disabled:cursor-not-allowed`}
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
  )
}

export default SizeStockFields
