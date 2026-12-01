import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { PolicySource } from '../../types'

/**
 * Store policies the answer was grounded in. Products are shown as cards under the answer
 * instead, and similarity scores live in the admin Debug tab rather than in the shopper UI.
 */
const SourcesPanel = ({ policies = [] }: { policies?: PolicySource[] }) => {
  const [isOpen, setIsOpen] = useState(false)

  if (!policies.length) return null

  return (
    <div className="mt-3">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex items-center gap-1 text-xs font-medium text-ink-fade hover:text-ink cursor-pointer bg-transparent border-none p-0"
      >
        Based on store policy ({policies.length})
        <ChevronDown size={12} aria-hidden="true" className={`transition-transform ${isOpen ? '' : '-rotate-90'}`} />
      </button>

      {isOpen && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {policies.map(p => (
            <span key={p.slug} className="text-xs rounded-full bg-white/5 px-2.5 py-1 text-mist">
              {p.title}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export default SourcesPanel;