/** Three bouncing dots, shown inside the answer bubble from "sent" until the first word arrives. */
const TypingIndicator = () => (
  <div role="status" aria-label="Assistant is writing a response" className="flex items-center gap-1 h-[22px]">
    <span className="typing-dot w-1.5 h-1.5 rounded-full bg-ink-fade" />
    <span className="typing-dot w-1.5 h-1.5 rounded-full bg-ink-fade" />
    <span className="typing-dot w-1.5 h-1.5 rounded-full bg-ink-fade" />
  </div>
)

export default TypingIndicator;