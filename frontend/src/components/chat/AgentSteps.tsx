import { Check, Loader2, X } from 'lucide-react'
import type { ToolStep } from '../../types'

/**
 * The lookups the assistant ran for this answer ("Checking stock: ...", "Searching products: ...").
 * Shown above the answer so the shopper can see where live data came from.
 */
const AgentSteps = ({ steps }: { steps: ToolStep[] }) => {
  if (!steps.length) return null

  return (
    <ul aria-label="Lookups made for this answer" className="mb-2 flex flex-col gap-1 list-none p-0 m-0">
      {steps.map(s => (
        <li key={s.id} className="flex items-center gap-1.5 text-xs text-ink-fade min-w-0">
          {s.status === 'running' && <Loader2 size={12} className="animate-spin shrink-0" aria-hidden="true" />}
          {s.status === 'done' && <Check size={12} className="text-lime shrink-0" aria-hidden="true" />}
          {s.status === 'error' && <X size={12} className="text-stamp-red shrink-0" aria-hidden="true" />}
          <span className="truncate">{s.label}</span>
          {s.status !== 'running' && s.summary && <span className="text-ink-faint shrink-0">· {s.summary}</span>}
        </li>
      ))}
    </ul>
  )
}

export default AgentSteps
