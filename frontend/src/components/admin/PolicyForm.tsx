import { useCallback, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { ApiError } from '../../lib/http-client'
import { POLICY_LIMITS, policyFormSchema, type PolicyFormValues } from '../../schemas/policy'
import type { PolicyInput, PolicyRecord } from '../../types/api'
import { Field, inputClass } from '../shared/FormField'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// Suggestions only: the type is free text in the DB. Existing types from the table are added too.
const TYPE_SUGGESTIONS = ['returns', 'refund', 'exchange', 'shipping', 'payment', 'sizing', 'care', 'contact']

const EMPTY: PolicyFormValues = { slug: '', type: '', title: '', summary: '', content: '', status: 'active' }

const toFormValues = (p: PolicyRecord): PolicyFormValues => ({
  slug: p.slug,
  type: p.type,
  title: p.title,
  summary: p.summary,
  content: p.content,
  status: p.status,
})

type TextField = 'slug' | 'type' | 'title' | 'summary' | 'content'

interface PolicyFormProps {
  mode: 'create' | 'edit'
  policy?: PolicyRecord | null
  /** Types already used by other policies, offered as suggestions */
  existingTypes: string[]
  /** Should reject on failure. An ApiError with a `field` is shown under that field. */
  onSubmit: (payload: PolicyInput) => Promise<void>
  onClose: () => void
}

const PolicyForm = ({ mode, policy, existingTypes, onSubmit, onClose }: PolicyFormProps) => {
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PolicyFormValues>({
    resolver: zodResolver(policyFormSchema),
    defaultValues: policy ? toFormValues(policy) : EMPTY,
    mode: 'onTouched',
  })

  const dialogRef = useRef<HTMLDivElement>(null)
  const contentLength = watch('content')?.length ?? 0

  const requestClose = useCallback(() => {
    if (isSubmitting) return
    if (isDirty && !window.confirm('Discard your changes?')) return
    onClose()
  }, [isSubmitting, isDirty, onClose])

  // Focus the first field, and hand focus back to whatever opened the dialog when it closes
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    setFocus(mode === 'create' ? 'slug' : 'title')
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
    // The slug is fixed after creation, so an edit never sends it
    const { slug, ...rest } = values
    const payload: PolicyInput = mode === 'create' ? { slug, ...rest } : rest
    try {
      await onSubmit(payload)
    } catch (e) {
      if (e instanceof ApiError && e.field && e.field in values) {
        const field = e.field as keyof PolicyFormValues
        setError(field, { type: 'server', message: e.message })
        setFocus(field)
      } else {
        setError('root.server', {
          type: 'server',
          message: e instanceof Error ? e.message : 'Could not save the policy. Try again.',
        })
      }
    }
  })

  const text = (name: TextField) => {
    const invalid = Boolean(errors[name])
    return {
      id: `polf-${name}`,
      'aria-invalid': invalid || undefined,
      'aria-describedby': invalid ? `polf-${name}-error` : undefined,
      className: inputClass(invalid),
      ...register(name),
    }
  }

  const typeOptions = Array.from(new Set([...existingTypes, ...TYPE_SUGGESTIONS])).sort()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={requestClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="polf-title"
        className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto bg-card shadow-modal p-6"
      >
        <span className="index-card-rule" aria-hidden="true" />
        <h3 id="polf-title" className="font-display text-lg font-semibold text-ink mb-5">
          {mode === 'create' ? 'New policy' : 'Edit policy'}
        </h3>

        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <Field
              idPrefix="polf"
              id="slug"
              label="Slug *"
              error={errors.slug?.message}
              hint={mode === 'edit' ? 'Fixed after creation' : 'Unique id, e.g. return-window'}
            >
              <input
                {...text('slug')}
                readOnly={mode === 'edit'}
                tabIndex={mode === 'edit' ? -1 : undefined}
                autoComplete="off"
                placeholder="e.g. return-window"
              />
            </Field>
            <Field idPrefix="polf" id="type" label="Type *" error={errors.type?.message} hint="Groups policies in the list">
              <input {...text('type')} list="policy-type-options" autoComplete="off" placeholder="e.g. returns" />
            </Field>
          </div>

          <Field idPrefix="polf" id="title" label="Title *" error={errors.title?.message}>
            <input {...text('title')} autoComplete="off" placeholder="e.g. Return window" />
          </Field>

          <Field
            idPrefix="polf"
            id="summary"
            label="Summary *"
            error={errors.summary?.message}
            hint="One line. It is embedded with the title and text, so make it say what the policy answers."
          >
            <textarea {...text('summary')} rows={2} placeholder="e.g. Unworn items can be returned within 7 days of delivery." />
          </Field>

          <Field
            idPrefix="polf"
            id="content"
            label="Policy text *"
            error={errors.content?.message}
            hint={`${contentLength.toLocaleString('en-IN')} / ${POLICY_LIMITS.content.toLocaleString('en-IN')} characters. Write exact numbers, conditions and contact details: the assistant quotes this.`}
          >
            <textarea {...text('content')} rows={9} placeholder="Window, conditions, exceptions, fees, how to start…" />
          </Field>

          <Field idPrefix="polf" id="status" label="Status">
            <select {...register('status')} id="polf-status" className={inputClass(false)}>
              <option value="active" className="bg-card">Active (the assistant can quote it)</option>
              <option value="draft" className="bg-card">Draft (hidden from the assistant)</option>
            </select>
          </Field>

          <datalist id="policy-type-options">
            {typeOptions.map(t => <option key={t} value={t} />)}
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
              {isSubmitting ? 'Saving & indexing…' : mode === 'create' ? 'Create policy' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default PolicyForm;