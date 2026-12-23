import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import type { ChatMessage, PolicySource, SearchResult, ToolStep } from '../types'
import type { ChatHistoryMessage } from '../types/api'
import { chatService } from '../services/chat'
import { chatLogService } from '../services/chatlog'
import { useCatalog } from '../context/catalog'
import { buildChatPrompts } from '../lib/suggestions'

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'ai',
  content: "Hello! I'm your AI product assistant. Ask me about our products, sizing, shipping or returns.",
  timestamp: new Date().toISOString(),
}

const ERROR_TEXT = 'Sorry, something went wrong while searching. Please try again.'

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

/** Tools can find more products after the first retrieval; keep the first copy of each. */
const mergeSources = (current: SearchResult[], incoming: SearchResult[]): SearchResult[] => {
  const seen = new Set(current.map(r => r.productId))
  return [...current, ...incoming.filter(r => !seen.has(r.productId))]
}

/** A tool step arrives twice (running, then done/error) with the same id. */
const upsertStep = (steps: ToolStep[], step: ToolStep): ToolStep[] =>
  steps.some(s => s.id === step.id) ? steps.map(s => (s.id === step.id ? step : s)) : [...steps, step]

/** What the model sees of the conversation: no welcome text and no failed turns. */
const toHistory = (messages: ChatMessage[]): ChatHistoryMessage[] =>
  messages
    .filter(m => m.id !== 'welcome' && !m.failed)
    .map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.content }))

export const useChat = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE])
  const [inputValue, setInputValue] = useState('')
  /** Id of the answer that is being written right now, or null when idle. */
  const [streamingId, setStreamingId] = useState<string | null>(null)
  const { products } = useCatalog()
  const suggestedPrompts = useMemo(() => buildChatPrompts(products), [products])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const sessionId = useRef(getSessionId())
  const abortRef = useRef<AbortController | null>(null)

  const isStreaming = streamingId !== null
  const canSend = Boolean(inputValue.trim()) && !isStreaming

  // Follow the answer as it grows. Smooth scrolling restarts on every token, so it jitters while streaming.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' })
  }, [messages, isStreaming])

  // Leaving the page mid-answer should not keep the request running
  useEffect(() => () => abortRef.current?.abort(), [])

  const patchMessage = useCallback((id: string, changes: Partial<ChatMessage>) => {
    setMessages(prev => prev.map(m => (m.id === id ? { ...m, ...changes } : m)))
  }, [])

  const sendMessage = useCallback(
    async (text?: string) => {
      const query = (text ?? inputValue).trim()
      if (!query || isStreaming) return

      const now = Date.now()
      const aiId = `msg-${now}-ai`
      const history = toHistory(messages)
      const controller = new AbortController()
      abortRef.current = controller

      // The empty AI message is the placeholder the answer streams into; it shows the typing dots until text arrives
      setMessages(prev => [
        ...prev,
        { id: `msg-${now}-u`, role: 'user', content: query, timestamp: new Date(now).toISOString() },
        { id: aiId, role: 'ai', content: '', timestamp: new Date(now).toISOString() },
      ])
      setInputValue('')
      setStreamingId(aiId)

      let content = ''
      let results: SearchResult[] = []
      let policies: PolicySource[] = []
      let steps: ToolStep[] = []

      try {
        // Sources arrive first on the same stream, so no separate search request is needed
        for await (const event of chatService.streamChat(query, history, controller.signal)) {
          if (event.type === 'sources') {
            results = mergeSources(results, event.results)
          } else if (event.type === 'policies') {
            policies = event.results
          } else if (event.type === 'tool') {
            steps = upsertStep(steps, event.step)
            patchMessage(aiId, { steps })
          } else if (event.type === 'token') {
            content += event.token
            patchMessage(aiId, { content })
          }
        }

        patchMessage(aiId, {
          content,
          sources: results.length ? results.map(({ productId, productName, score }) => ({ productId, productName, score })) : undefined,
          policies: policies.length ? policies : undefined,
          steps: steps.length ? steps : undefined,
        })

        chatLogService
          .create({
            sessionId: sessionId.current,
            userQuery: query,
            aiResponse: content,
            messageCount: history.length + 2, // prior turns (welcome excluded) + this question and answer
          })
          .catch(() => { /* a failed log write must not disturb the chat */ })
      } catch {
        if (controller.signal.aborted) return // the chat was cleared; nothing to show
        // Keep whatever text already arrived and say the answer is incomplete
        patchMessage(aiId, content ? { content: `${content}\n\n_The answer was cut off. Please try again._` } : { content: ERROR_TEXT, failed: true })
      } finally {
        // Only the newest request owns the "busy" state (Clear + send again can overlap an old request)
        if (abortRef.current === controller) {
          abortRef.current = null
          setStreamingId(null)
        }
      }
    },
    [inputValue, isStreaming, messages, patchMessage],
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      // isComposing: Enter confirms an IME candidate (Hindi, Japanese, ...) and must not send
      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
        e.preventDefault()
        void sendMessage()
      }
    },
    [sendMessage],
  )

  const clearChat = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setStreamingId(null)
    setMessages([WELCOME_MESSAGE])
    setInputValue('')
  }, [])

  return {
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
  }
}