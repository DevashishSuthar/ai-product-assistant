export type AdminTab = 'overview' | 'products' | 'embeddings' | 'logs' | 'debug'

export interface Source {
  productId: string
  productName: string
  score: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'ai'
  content: string
  timestamp: string
  sources?: Source[]
  reasoning?: string
}

export interface ChatLog {
  id: string
  sessionId: string
  userQuery: string
  aiResponsePreview: string
  fullAiResponse: string
  timestamp: string
  messageCount: number
}

export interface RetrievalChunk {
  productId: string
  productName: string
  content: string
  score: number
}

export interface AdminStats {
  totalProducts: number
  indexedProducts: number
  pendingEmbeddings: number
  failedEmbeddings: number
  lastSyncTime: string
  totalChatSessions: number
  avgResponseMs: number
  status: 'healthy' | 'degraded' | 'down'
}
