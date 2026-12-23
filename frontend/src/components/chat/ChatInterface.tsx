import { useEffect } from 'react'
import { SendHorizonal, Loader2 } from 'lucide-react'

import { useChat } from '../../hooks/useChat'
import ChatHeader from './ChatHeader'
import MessageBubble from './MessageBubble'

/**
 * `active` is false while the back office is showing. The chat stays mounted (so messages and any
 * answer still streaming survive the switch) and is only hidden.
 */
const ChatInterface = ({ active = true }: { active?: boolean }) => {
  const {
    messages,
    inputValue,
    setInputValue,
    isStreaming,
    streamingId,
    suggestedPrompts,
    messagesEndRef,
    sendMessage,
    handleKeyDown,
    canSend,
    clearChat,
  } = useChat()

  // A hidden (display: none) list loses its scroll position, so jump back to the latest message
  useEffect(() => {
    if (active) messagesEndRef.current?.scrollIntoView({ block: 'end' })
  }, [active, messagesEndRef])

  return (
    <main className="flex flex-col flex-1 min-w-0 min-h-0 bg-void">
      <div className="flex flex-col w-full max-w-3xl mx-auto h-full min-h-0">
        <ChatHeader onClear={clearChat} />

        <div
          className="flex-1 overflow-y-auto px-4 sm:px-6 py-6"
          role="log"
          aria-live="polite"
          aria-busy={isStreaming}
          aria-label="Conversation"
        >
          <div className="flex flex-col gap-6">
            {messages.map(m => (
              <MessageBubble key={m.id} message={m} isStreaming={m.id === streamingId} />
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="px-4 sm:px-6 pb-4 pt-2 shrink-0">
          <div className="flex gap-1.5 overflow-x-auto pb-2.5 [scrollbar-width:none]">
            {suggestedPrompts.map(p => (
              <button
                key={p}
                disabled={isStreaming}
                className="shrink-0 px-3 py-1.5 rounded-full text-xs cursor-pointer border-none bg-white/5 text-mist whitespace-nowrap select-none hover:bg-white/10 hover:text-ink disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => sendMessage(p)}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-graphite bg-carbon p-1.5 pl-4 focus-within:border-mist transition-colors">
            <input
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Message"
              placeholder={isStreaming ? 'Assistant is replying…' : 'Ask about anything in the store…'}
              className="flex-1 min-w-0 bg-transparent border-none outline-none! text-ink text-sm placeholder:text-ink-faint py-2"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!canSend}
              aria-label={isStreaming ? 'Assistant is replying' : 'Send message'}
              className={`flex items-center justify-center rounded-md w-9 h-9 border-none shrink-0 active:scale-95 ${
                isStreaming
                  ? 'bg-white/5 cursor-progress text-lime'
                  : canSend
                    ? 'bg-lime hover:bg-lime-hover cursor-pointer text-void'
                    : 'bg-white/5 cursor-not-allowed text-ink-faint'
              }`}
            >
              {isStreaming ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <SendHorizonal size={15} aria-hidden="true" />}
            </button>
          </div>

          <p className="text-xs text-ink-faint text-center mt-2.5">
            Answers come from our catalog and store policies. Prices may vary.
          </p>
        </div>
      </div>
    </main>
  )
}

export default ChatInterface;