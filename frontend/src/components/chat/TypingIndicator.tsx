import AIAvatar from './AIAvatar'

const TypingIndicator = () => (
  <div className="flex gap-2.5 items-center message-enter" role="status" aria-label="Assistant is typing">
    <AIAvatar />
    <div className="flex items-center gap-1 px-3 py-2.5 rounded-xl bg-white/[0.03] border border-graphite">
      <div className="typing-dot w-1.5 h-1.5 rounded-full bg-ink-fade" />
      <div className="typing-dot w-1.5 h-1.5 rounded-full bg-ink-fade" />
      <div className="typing-dot w-1.5 h-1.5 rounded-full bg-ink-fade" />
    </div>
  </div>
)

export default TypingIndicator
