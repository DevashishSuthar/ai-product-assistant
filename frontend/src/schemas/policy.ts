import { z } from 'zod'

export const POLICY_LIMITS = { slug: 60, type: 40, title: 120, summary: 500, content: 5000 } as const

// Same rule as the API: a leftover {{TOKEN}} or [SUPPORT EMAIL] would be quoted to shoppers as-is
const hasPlaceholder = (v: string) => /\{\{\s*[A-Z0-9_]+\s*\}\}/.test(v) || /\[[A-Z][A-Z0-9 _-]{2,}\]/.test(v)
const noPlaceholder = (v: string) => !hasPlaceholder(v)
const PLACEHOLDER_MESSAGE = 'Replace the {{TOKEN}} / [PLACEHOLDER] with the real value'

export const policyFormSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Slug is required')
    .max(POLICY_LIMITS.slug, `Max ${POLICY_LIMITS.slug} characters`)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lowercase letters, numbers and single hyphens, e.g. return-window'),
  type: z.string().trim().toLowerCase().min(1, 'Choose or type a type').max(POLICY_LIMITS.type, `Max ${POLICY_LIMITS.type} characters`),
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(POLICY_LIMITS.title, `Max ${POLICY_LIMITS.title} characters`)
    .refine(noPlaceholder, PLACEHOLDER_MESSAGE),
  summary: z
    .string()
    .trim()
    .min(1, 'Add a one-line summary: it is embedded with the policy')
    .max(POLICY_LIMITS.summary, `Max ${POLICY_LIMITS.summary} characters`)
    .refine(noPlaceholder, PLACEHOLDER_MESSAGE),
  content: z
    .string()
    .trim()
    .min(1, 'Add the policy text: the assistant answers from it')
    .max(POLICY_LIMITS.content, `Max ${POLICY_LIMITS.content} characters`)
    .refine(noPlaceholder, PLACEHOLDER_MESSAGE),
  status: z.enum(['active', 'draft']),
})

export type PolicyFormValues = z.infer<typeof policyFormSchema>
