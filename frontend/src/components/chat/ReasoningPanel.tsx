import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

const ReasoningPanel = ({ reasoning }: { reasoning: string }) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="mt-3">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex items-center gap-1 text-xs font-medium text-ink-fade hover:text-ink cursor-pointer bg-transparent border-none p-0"
      >
        Reasoning
        <ChevronDown size={12} aria-hidden="true" className={`transition-transform ${isOpen ? '' : '-rotate-90'}`} />
      </button>
      {isOpen && (
        <p className="mt-2 pl-3 border-l border-smoke text-xs text-ink-fade leading-[1.6] whitespace-pre-wrap">{reasoning}</p>
      )}
    </div>
  )
}

export default ReasoningPanel
