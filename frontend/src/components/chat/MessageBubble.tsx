import type { ChatMessage } from '../../types'
import AIAvatar from './AIAvatar'
import MessageContent from './MessageContent'
import ProductSuggestions from './ProductSuggestions'
import SourcesPanel from './SourcesPanel'
import ReasoningPanel from './ReasoningPanel'

const MessageBubble = ({ message }: { message: ChatMessage }) => {
  const isUser = message.role === 'user'

  const timeStr = new Date(message.timestamp).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })

  if (isUser) {
    return (
      <div className="flex flex-col items-end message-user">
        <div className="max-w-[85%] rounded-xl rounded-br-md bg-white/[0.07] px-3.5 py-2.5">
          <p className="text-sm text-ink leading-[1.55] whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <time className="text-xs text-ink-faint mt-1 num">{timeStr}</time>
      </div>
    )
  }

  return (
    <div className="flex gap-2.5 items-start message-ai">
      <AIAvatar />
      <div className="min-w-0 flex-1 pt-0.5">
        <MessageContent content={message.content} />
        {message.reasoning && <ReasoningPanel reasoning={message.reasoning} />}
        <ProductSuggestions content={message.content} sources={message.sources} />
        <SourcesPanel policies={message.policies} />
        <time className="block text-xs text-ink-faint mt-1.5 num">{timeStr}</time>
      </div>
    </div>
  )
}

export default MessageBubble;