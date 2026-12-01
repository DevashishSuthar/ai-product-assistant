import { z } from 'zod'

export const MAX_SIZES = 20

const optionalText = z.string().trim().max(100, 'Keep this under 100 characters')

/**
 * Numbers are kept as strings in the form (so an empty box is "" rather than NaN) and converted
 * in lib/productForm.ts when the payload is built.
 */
export const sizeRowSchema = z.object({
  size: z.string().trim().min(1, 'Size is required').max(12, 'Max 12 characters'),
  qty: z
    .string()
    .trim()
    .regex(/^\d+$/, 'Whole number, 0 or more')
    .refine(v => Number(v) <= 100000, 'Max 100,000'),
})

export const productFormSchema = z.object({
  sku: z.string().trim().min(1, 'SKU is required').max(40, 'Max 40 characters').regex(/^\S+$/, 'No spaces'),
  name: z.string().trim().min(1, 'Name is required').max(120, 'Max 120 characters'),
  category: z.string().trim().min(1, 'Choose or type a category').max(60, 'Max 60 characters'),
  description: z.string().trim().min(1, 'Add a description: the assistant answers from it'),
  // Stricter than the API (which allows 0): a ₹0 price is almost always a typo.
  price: z
    .string()
    .trim()
    .min(1, 'Enter a price')
    .regex(/^\d+$/, 'Whole rupees, digits only')
    .refine(v => Number(v) > 0, 'Price must be above ₹0'),
  color: optionalText,
  fit: optionalText,
  material: optionalText,
  status: z.enum(['active', 'draft']),
  sizes: z
    .array(sizeRowSchema)
    .max(MAX_SIZES, `At most ${MAX_SIZES} sizes`)
    .superRefine((rows, ctx) => {
      const seen = new Set<string>()
      rows.forEach((row, i) => {
        const key = row.size.trim().toLowerCase()
        if (!key) return
        if (seen.has(key)) ctx.addIssue({ code: 'custom', message: 'Duplicate size', path: [i, 'size'] })
        seen.add(key)
      })
    }),
})

export type ProductFormValues = z.infer<typeof productFormSchema>
