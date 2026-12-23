import type { ReactNode } from 'react'

const TONES = {
  error: 'bg-stamp-red/8 border-stamp-red/40 text-stamp-red',
  notice: 'bg-paper-kraft/10 border-paper-kraft/40 text-paper-kraft-darker',
} as const

interface AlertProps {
  tone?: keyof typeof TONES
  /** Adds a ✕ button that calls this. */
  onDismiss?: () => void
  className?: string
  children: ReactNode
}

/** Inline banner for errors and notices. Errors are announced immediately, notices politely. */
const Alert = ({ tone = 'error', onDismiss, className = '', children }: AlertProps) => (
  <div
    role={tone === 'error' ? 'alert' : 'status'}
    className={`px-4 py-3 border rounded-md text-xs flex items-center justify-between gap-4 ${TONES[tone]} ${className}`}
  >
    <span>{children}</span>
    {onDismiss && (
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="shrink-0 bg-transparent border-none cursor-pointer text-current opacity-60 hover:opacity-100"
      >
        ✕
      </button>
    )}
  </div>
)

export default Alert
