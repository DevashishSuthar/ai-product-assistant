import { useState } from 'react'
import { ChevronRight } from 'lucide-react'

const ReasoningPanel = ({ reasoning }: { reasoning: string }) => {
  const [open, setOpen] = useState(false)

  return (
    <div className="mt-1.5">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1 bg-transparent border-none cursor-pointer text-text-subtle text-[11px] font-medium p-0 hover:text-text-secondary transition-colors"
      >
        <ChevronRight
          size={12}
          className={`transition-transform duration-150 ${open ? 'rotate-90' : ''}`}
        />
        View AI reasoning
      </button>
      {open && (
        <div className="mt-1.5 px-2.5 py-2 bg-surface-sunken border border-border-muted rounded-lg">
          <p className="text-xs text-text-muted leading-relaxed font-mono">{reasoning}</p>
        </div>
      )}
    </div>
  )
}

export default ReasoningPanel
