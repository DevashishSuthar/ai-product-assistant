import type { LucideIcon } from 'lucide-react'
import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'

/** Centered spinner + text for a panel that is loading its first data. */
export const LoadingState = ({ label }: { label: string }) => (
  <div role="status" className="flex items-center justify-center py-16 gap-2 text-ink-fade text-sm">
    <Loader2 size={16} className="animate-spin text-stamp-blue" aria-hidden="true" />
    {label}
  </div>
)

/** Icon + message (+ optional action) for a list with nothing in it. */
export const EmptyState = ({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children?: ReactNode
}) => (
  <div className="flex flex-col items-center justify-center py-16 gap-2 text-center text-ink-fade">
    <Icon size={28} className="text-ink-faint" aria-hidden="true" />
    <p className="text-sm">{title}</p>
    {children}
  </div>
)
