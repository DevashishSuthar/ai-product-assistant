import { useState, useRef, useEffect } from 'react'
import { SendHorizonal, Loader2 } from 'lucide-react'

import type { ChatMessage } from '../../types'
import { aiApi, chatLogApi, productApi, type SearchResult } from '../../services/api'
import ChatHeader from './ChatHeader'
import MessageBubble from './MessageBubble'
import TypingIndicator from './TypingIndicator'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

const FALLBACK_PROMPTS = [
  'Show me top products from the catalog',
  'Help me choose the right item',
  'Recommend the best deals available',
]

interface ChatInterfaceProps {
  onResults?: (query: string, results: SearchResult[]) => void
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'ai',
  content: "Hello! I'm your AI product assistant. Ask me anything about our product catalog — I'll find the best matches for you.",
  timestamp: new Date().toISOString(),
}

const ChatInterface = ({ onResults }: ChatInterfaceProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [suggestedPrompts, setSuggestedPrompts] = useState<string[]>(FALLBACK_PROMPTS)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const sessionId = useRef(crypto.randomUUID())

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    productApi.list()
      .then(products => {
        if (!products.length) {
          setSuggestedPrompts(FALLBACK_PROMPTS)
          return
        }

        const categories = Array.from(new Set(products.map(p => p.category))).slice(0, 3)
        const brands = Array.from(new Set(products.map(p => p.name.split(' ')[0]))).slice(0, 2)

        const prompts = [] as string[]
        if (categories[0]) prompts.push(`Top ${categories[0].toLowerCase()} products`)
        if (categories[1]) prompts.push(`Best ${categories[1].toLowerCase()} under ₹15000`)
        if (brands.length >= 2) prompts.push(`Compare ${brands[0]} vs ${brands[1]}`)
        if (prompts.length === 0) prompts.push(...FALLBACK_PROMPTS)

        setSuggestedPrompts(prompts)
      })
      .catch(() => setSuggestedPrompts(FALLBACK_PROMPTS))
  }, [])

  const handleSend = async (text?: string) => {
    const query = (text ?? inputValue).trim()
    if (!query || isTyping) return

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: query,
      timestamp: new Date().toISOString(),
    }

    const history = messages
      .filter(m => m.id !== 'welcome')
      .map(m => ({
        role: m.role === 'ai' ? 'assistant' : 'user',
        content: m.content,
      } as { role: 'user' | 'assistant'; content: string }))

    setMessages(prev => [...prev, userMsg])
    setInputValue('')
    setIsTyping(true)

    const aiMsgId = `msg-${Date.now()}-ai`

    try {
      // Run search in parallel to populate product panel and get sources
      const searchPromise = aiApi.search(query).catch(() => ({ results: [] as SearchResult[] }))

      const response = await fetch(`${BASE_URL}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, history }),
      })

      if (!response.ok || !response.body) {
        throw new Error(`HTTP ${response.status}`)
      }

      // Insert placeholder AI message so streamed text renders live
      setMessages(prev => [...prev, {
        id: aiMsgId,
        role: 'ai',
        content: '',
        timestamp: new Date().toISOString(),
      }])
      setIsTyping(false)

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let fullContent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const token = line.slice(6)
          if (token === '[DONE]') break
          if (token === '[ERROR]') throw new Error('Stream error from server')
          fullContent += token
          setMessages(prev =>
            prev.map(m => m.id === aiMsgId ? { ...m, content: fullContent } : m)
          )
        }
      }

      // After stream finishes, resolve sources and update message
      const { results } = await searchPromise
      const sources = results.map(r => ({
        productId:   r.productId,
        productName: r.productName,
        score:       r.score,
      }))

      setMessages(prev =>
        prev.map(m =>
          m.id === aiMsgId
            ? { ...m, content: fullContent, sources: sources.length > 0 ? sources : undefined }
            : m
        )
      )

      onResults?.(query, results)

      chatLogApi.create({
        sessionId:    sessionId.current,
        userQuery:    query,
        aiResponse:   fullContent,
        messageCount: messages.length + 2,
      }).catch(() => {/* ignore persistence errors */})
    } catch (err) {
      setIsTyping(false)
      setMessages(prev => {
        // Remove the empty placeholder if it was added
        const filtered = prev.filter(m => m.id !== aiMsgId || m.content !== '')
        const hasPlaceholder = prev.some(m => m.id === aiMsgId)
        if (hasPlaceholder) {
          return prev.map(m => m.id === aiMsgId
            ? { ...m, content: 'Sorry, something went wrong while searching. Please try again.' }
            : m
          )
        }
        return [...filtered, {
          id: `msg-${Date.now()}-err`,
          role: 'ai' as const,
          content: 'Sorry, something went wrong while searching. Please try again.',
          timestamp: new Date().toISOString(),
        }]
      })
    } finally {
      setIsTyping(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const canSend = Boolean(inputValue.trim()) && !isTyping

  return (
    <main className="flex flex-col flex-1 bg-surface-base overflow-hidden">
      <ChatHeader />

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="flex flex-col gap-4 max-w-3xl mx-auto">
          {messages.map(m => (
            <MessageBubble key={m.id} message={m} />
          ))}
          {isTyping && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input area */}
      <div className="px-6 pb-5 pt-3 border-t border-border-subtle bg-surface-base shrink-0">
        <div className="max-w-3xl mx-auto flex flex-col gap-3">
          {/* Suggested prompts */}
          <div className="flex flex-wrap gap-2">
            {suggestedPrompts.map(p => (
              <button key={p} className="inline-flex items-center gap-1 px-3 py-1.25 rounded-full text-xs font-medium cursor-pointer border border-border-muted bg-surface-overlay text-text-muted transition-[background,color,border-color] duration-[0.12s] whitespace-nowrap select-none hover:bg-accent-blue-subtle hover:border-accent-blue hover:text-accent-blue-light" onClick={() => handleSend(p)}>
                {p}
              </button>
            ))}
          </div>

          {/* Input row */}
          <div className="flex items-center gap-2 bg-surface-overlay border border-border-default rounded-card pl-4 pr-1.5 py-1.5 transition-colors">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about any product, brand, or category"
              className="flex-1 bg-transparent border-none outline-none text-text-primary text-sm leading-snug"
            />
            <button
              onClick={() => handleSend()}
              disabled={!canSend}
              className={`flex items-center justify-center rounded-xl w-9.5 h-9.5 border-none shrink-0 transition-all hover:brightness-[1.15] active:scale-[0.94] ${
                canSend
                  ? 'bg-accent-blue cursor-pointer'
                  : 'bg-surface-elevated cursor-not-allowed'
              }`}
            >
              {isTyping ? (
                <Loader2 size={15} className="animate-spin text-white" />
              ) : (
                <SendHorizonal size={15} className={canSend ? 'text-white' : 'text-text-disabled'} />
              )}
            </button>
          </div>

          <p className="text-[11px] text-text-faint text-center">
            AI responses are based on indexed product catalog. Prices may vary.
          </p>
        </div>
      </div>
    </main>
  )
}

export default ChatInterface
