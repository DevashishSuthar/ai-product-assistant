import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import type { ChatMessage, PolicySource, SearchResult } from '../types'
import type { Product } from '../types/api'
import { chatService } from '../services/chat'
import { chatLogService } from '../services/chatlog'
import { useCatalog } from '../context/catalog'
import { formatPrice } from '../lib/currency'

const FALLBACK_PROMPTS = [
  'Show me top products from the catalog',
  'Help me choose the right item',
  'Recommend the best deals available',
]

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'ai',
  content: "Hello! I'm your AI product assistant. Ask me about our products, sizing, shipping or returns.",
  timestamp: new Date().toISOString(),
}

const SESSION_KEY = 'chat-session-id'

// Persisted so reloading the page continues the same session in the chat logs
const getSessionId = () => {
  try {
    const existing = localStorage.getItem(SESSION_KEY)
    if (existing) return existing
    const id = crypto.randomUUID()
    localStorage.setItem(SESSION_KEY, id)
    return id
  } catch {
    return crypto.randomUUID() // storage blocked (private mode, embedded iframe)
  }
}

const buildSuggestedPrompts = (products: Product[]): string[] => {
  if (!products.length) return FALLBACK_PROMPTS

  const categories = Array.from(new Set(products.map(p => p.category))).slice(0, 3)
  const [first, second] = products.filter(p => p.category === categories[0])

  // "Under ₹X" cap derived from the real catalog: next 500 above the category's median price
  const capFor = (category: string) => {
    const prices = products.filter(p => p.category === category).map(p => p.price).sort((a, b) => a - b)
    const median = prices[Math.floor(prices.length / 2)] ?? 0
    return (Math.floor(median / 500) + 1) * 500
  }

  const prompts: string[] = []
  if (categories[0]) prompts.push(`Top ${categories[0].toLowerCase()} products`)
  if (categories[1]) prompts.push(`Best ${categories[1].toLowerCase()} under ${formatPrice(capFor(categories[1]))}`)
  if (first && second) prompts.push(`Compare ${first.name} vs ${second.name}`)
  prompts.push("What's your return policy?")
  return prompts
}

export const useChat = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const { products } = useCatalog()
  const suggestedPrompts = useMemo(() => buildSuggestedPrompts(products), [products])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const sessionId = useRef(getSessionId())

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const sendMessage = useCallback(async (text?: string) => {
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
      // Insert placeholder AI message so streamed text renders live
      setMessages(prev => [...prev, {
        id: aiMsgId,
        role: 'ai',
        content: '',
        timestamp: new Date().toISOString(),
      }])
      setIsTyping(false)

      let fullContent = ''
      let results: SearchResult[] = []
      let policies: PolicySource[] = []

      // Sources arrive first on the same stream, so no separate search request is needed
      for await (const event of chatService.streamChat(query, history)) {
        if (event.type === 'sources') {
          results = event.results
        } else if (event.type === 'policies') {
          policies = event.results
        } else if (event.type === 'token') {
          fullContent += event.token
          setMessages(prev =>
            prev.map(m => m.id === aiMsgId ? { ...m, content: fullContent } : m)
          )
        }
      }

      const sources = results.map(r => ({
        productId:   r.productId,
        productName: r.productName,
        score:       r.score,
      }))

      setMessages(prev =>
        prev.map(m =>
          m.id === aiMsgId
            ? {
              ...m,
              content: fullContent,
              sources: sources.length > 0 ? sources : undefined,
              policies: policies.length > 0 ? policies : undefined,
            }
            : m
        )
      )

      chatLogService.create({
        sessionId:    sessionId.current,
        userQuery:    query,
        aiResponse:   fullContent,
        messageCount: history.length + 2, // prior turns (welcome excluded) + this question and answer
      }).catch(() => {/* ignore persistence errors */})
    } catch {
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
  }, [inputValue, isTyping, messages])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }, [sendMessage])

  const canSend = Boolean(inputValue.trim()) && !isTyping

  const clearChat = useCallback(() => {
    setMessages([WELCOME_MESSAGE])
    setInputValue('')
  }, [])

  return {
    messages,
    inputValue,
    setInputValue,
    isTyping,
    suggestedPrompts,
    messagesEndRef,
    inputRef,
    sendMessage,
    handleKeyDown,
    canSend,
    clearChat,
  }
}