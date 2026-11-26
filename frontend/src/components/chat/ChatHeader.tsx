import { Sparkles, Trash2 } from 'lucide-react'

const ChatHeader = ({ onClear }: { onClear: () => void }) => (
  <div className="px-5 h-14 flex items-center justify-between border-b border-graphite shrink-0">
    <div className="flex items-center gap-3">
      <div className="flex items-center justify-center w-8 h-8 rounded-md bg-white/5 text-lime" aria-hidden="true">
        <Sparkles size={15} />
      </div>
      <div>
        <h1 className="text-sm font-semibold text-ink leading-tight">Product assistant</h1>
        <p className="flex items-center gap-1.5 text-xs text-ink-fade">
          <span className="pulse-dot w-1.5 h-1.5 rounded-full bg-stamp-green" />
          Online
        </p>
      </div>
    </div>
    <button
      onClick={onClear}
      className="flex items-center gap-1.5 text-xs text-ink-fade hover:text-ink hover:bg-white/5 px-2.5 py-1.5 rounded-md cursor-pointer bg-transparent border-none"
    >
      <Trash2 size={12} aria-hidden="true" />
      Clear
    </button>
  </div>
)

export default ChatHeader
