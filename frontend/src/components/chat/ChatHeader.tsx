import { Sparkles, Trash2 } from 'lucide-react'

const ChatHeader = () => {
  return (
    <div className="px-5 py-3.5 border-b border-border-subtle bg-surface-raised flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center rounded-xl w-9 h-9 bg-accent-blue">
          <Sparkles size={16} className="text-white" />
        </div>
        <div>
          <h1 className="text-[15px] font-bold text-text-primary tracking-[-0.01em]">
            AI Shopping Assistant
          </h1>
          <div className="flex items-center gap-1.5">
            <div className="pulse-dot rounded-full w-1.5 h-1.5 bg-green-500" />
            <span className="text-[11px] text-text-subtle">Online · Powered by GPT-4o</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button className="flex items-center gap-1.5 bg-surface-overlay border border-border-default text-text-muted text-[11px] px-2.5 py-1.5 rounded-lg cursor-pointer font-medium hover:text-text-secondary hover:border-border-strong transition-colors">
          <Trash2 size={11} />
          Clear chat
        </button>
      </div>
    </div>
  )
}

export default ChatHeader
