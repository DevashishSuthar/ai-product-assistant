import AIAvatar from './AIAvatar'

const TypingIndicator = () => {
  return (
    <div className="flex gap-2.5 items-start">
      <AIAvatar />
      <div className="bg-surface-hover border border-border-default rounded-tl-sm rounded-tr-card rounded-bl-card rounded-br-card px-4 py-3 flex items-center gap-1">
        <div className="typing-dot w-2 h-2 rounded-full bg-text-subtle" />
        <div className="typing-dot w-2 h-2 rounded-full bg-text-subtle" />
        <div className="typing-dot w-2 h-2 rounded-full bg-text-subtle" />
        <span className="text-xs text-text-subtle ml-1.5">AI is thinking…</span>
      </div>
    </div>
  )
}

export default TypingIndicator
