import { memo } from 'react'
import type { ChatMessage } from '../../types'
import { formatTime } from '../../lib/utils'
import AIAvatar from './AIAvatar'
import AgentSteps from './AgentSteps'
import MessageContent from './MessageContent'
import ProductSuggestions from './ProductSuggestions'
import ReasoningPanel from './ReasoningPanel'
import SourcesPanel from './SourcesPanel'
import TypingIndicator from './TypingIndicator'

interface MessageBubbleProps {
  message: ChatMessage
  /** This answer is still being written. */
  isStreaming?: boolean
}

// memo: while one answer streams, every token updates that single message, so the others must not re-render
const MessageBubble = memo(({ message, isStreaming = false }: MessageBubbleProps) => {
  const timeStr = formatTime(message.timestamp)

  if (message.role === 'user') {
    return (
      <div className="flex flex-col items-end message-user">
        <div className="max-w-[85%] rounded-xl rounded-br-md bg-white/[0.07] px-3.5 py-2.5">
          <p className="text-sm text-ink leading-[1.55] whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <time className="text-xs text-ink-faint mt-1 num">{timeStr}</time>
      </div>
    )
  }

  // Sent, but not a single word back yet
  const waitingForText = isStreaming && !message.content

  return (
    <div className="flex gap-2.5 items-start message-ai">
      <AIAvatar />
      <div className="min-w-0 flex-1 pt-0.5">
        {message.steps && <AgentSteps steps={message.steps} />}
        {waitingForText ? (
          <TypingIndicator />
        ) : (
          <MessageContent content={message.content} streaming={isStreaming} />
        )}
        {message.reasoning && <ReasoningPanel reasoning={message.reasoning} />}
        {!isStreaming && <ProductSuggestions content={message.content} sources={message.sources} />}
        <SourcesPanel policies={message.policies} />
        {!isStreaming && <time className="block text-xs text-ink-faint mt-1.5 num">{timeStr}</time>}
      </div>
    </div>
  )
})

MessageBubble.displayName = 'MessageBubble'

export default MessageBubble;