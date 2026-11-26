import { Package } from 'lucide-react'
import type { Source } from '../../types'

const SourcesPanel = ({ sources }: { sources: Source[] }) => {
  return (
    <div className="mt-2.5 px-2.5 py-2 bg-accent-blue-subtle border border-accent-border rounded-lg">
      <p className="text-[11px] text-text-subtle font-semibold tracking-[0.05em] uppercase mb-1.5">Sources</p>
      <div className="flex flex-col gap-1.5">
        {sources.map(s => (
          <div key={s.productId} className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs text-text-dim">
              <Package size={11} className="text-text-subtle shrink-0" />
              {s.productName}
            </span>
            <span
              className={`text-[11px] font-medium ${
                s.score > 0.9 ? 'text-green-500' : s.score > 0.75 ? 'text-amber-500' : 'text-text-dim'
              }`}
            >
              {Math.round(s.score * 100)}% match
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default SourcesPanel
