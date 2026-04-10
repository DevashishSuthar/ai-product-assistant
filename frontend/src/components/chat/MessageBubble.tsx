import type { ChatMessage } from '../../types'
import AIAvatar from './AIAvatar'
import MessageContent from './MessageContent'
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
      <div className="message-enter flex justify-end gap-2">
        <div className="max-w-[75%]">
          <div className="bg-accent-blue rounded-tl-[14px] rounded-tr-[14px] rounded-bl-[14px] rounded-br-sm px-3.5 py-2.5">
            <p className="text-sm text-white leading-[1.55]">{message.content}</p>
          </div>
          <p className="text-[11px] text-text-disabled text-right mt-0.5">{timeStr}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="message-enter flex gap-2.5 items-start">
      <AIAvatar />
      <div className="max-w-[82%]">
        <div className="bg-surface-hover border border-border-default rounded-tl-sm rounded-tr-[14px] rounded-bl-[14px] rounded-br-[14px] px-3.5 py-2.5">
          <MessageContent content={message.content} />
        </div>
        {message.sources && message.sources.length > 0 && (
          <SourcesPanel sources={message.sources} />
        )}
        {message.reasoning && <ReasoningPanel reasoning={message.reasoning} />}
        <p className="text-[11px] text-text-disabled mt-0.5">{timeStr}</p>
      </div>
    </div>
  )
}

export default MessageBubble
