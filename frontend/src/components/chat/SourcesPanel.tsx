import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { MessageSource } from '../../types'

const SourcesPanel = ({ sources }: { sources: MessageSource[] }) => {
  const [isOpen, setIsOpen] = useState(true)

  if (!sources.length) return null

  return (
    <div className="mt-3">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex items-center gap-1 text-xs font-medium text-ink-fade hover:text-ink cursor-pointer bg-transparent border-none p-0"
      >
        Sources ({sources.length})
        <ChevronDown size={12} aria-hidden="true" className={`transition-transform ${isOpen ? '' : '-rotate-90'}`} />
      </button>

      {isOpen && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {sources.map(s => (
            <span
              key={s.productId}
              className="text-xs rounded-full bg-white/5 pl-2.5 pr-2 py-1 text-mist flex items-center gap-1.5"
            >
              {s.productName}
              <span
                className={`num ${s.score > 0.9 ? 'text-stamp-green' : s.score > 0.75 ? 'text-paper-kraft-darker' : 'text-ink-faint'}`}
              >
                {Math.round(s.score * 100)}%
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export default SourcesPanel
