import type { ReactNode } from 'react'

export const inputClass = (invalid: boolean) =>
  `w-full px-0 py-1.5 bg-transparent border-0 border-b ${
    invalid ? 'border-stamp-red' : 'border-ink-faint focus:border-ink'
  } rounded-none text-sm text-ink placeholder-ink-faint outline-none transition-colors`

/** Label + control + error/hint. `idPrefix` keeps ids unique when two forms share a page. */
export const Field = ({
  idPrefix,
  id,
  label,
  error,
  hint,
  children,
}: {
  idPrefix: string
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) => (
  <div className="flex flex-col gap-1">
    <label htmlFor={`${idPrefix}-${id}`} className="text-2xs font-medium text-ink-fade">
      {label}
    </label>
    {children}
    {error ? (
      <p id={`${idPrefix}-${id}-error`} className="text-2xs text-stamp-red">
        {error}
      </p>
    ) : hint ? (
      <p className="text-2xs text-ink-faint">{hint}</p>
    ) : null}
  </div>
)
