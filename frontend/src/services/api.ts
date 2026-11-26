const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export interface Product {
  id: string
  name: string
  description: string
  category: string
  price: number
}

export type ProductInput = Omit<Product, 'id'>

// ── Admin types ──────────────────────────────────────────────

export interface AdminStats {
  totalProducts:   number
  indexedProducts: number
  pendingProducts: number
  failedProducts:  number
  indexedPercent:  number
  status:          'healthy' | 'degraded' | 'down'
}

export interface EmbeddingRecord {
  productId:     string
  productName:   string
  category:      string
  status:        'indexed' | 'pending'
  dimensions:    number | null
  contentLength: number | null
}

export interface SearchResult {
  productId:   string
  productName: string
  category:    string
  content:     string
  score:       number
}

export interface SearchResponse {
  query:   string
  results: SearchResult[]
}

export interface ReindexResult {
  indexed: number
  failed:  number
}

// ── Shared fetch helper ──────────────────────────────────────

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`)
  }
  return res.json()
}

// ── Products API ─────────────────────────────────────────────

export const productApi = {
  list: () =>
    request<Product[]>('/api/products'),

  get: (id: string) =>
    request<Product>(`/api/products/${id}`),

  create: (data: ProductInput) =>
    request<Product>('/api/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<ProductInput>) =>
    request<Product>(`/api/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    request<{ message: string; product: Product }>(`/api/products/${id}`, {
      method: 'DELETE',
    }),
}

// ── Admin API ────────────────────────────────────────────────

export const adminApi = {
  /** AI Overview stats: product counts + system health status */
  getStats: () =>
    request<AdminStats>('/api/admin/stats'),

  /** Per-product embedding status for the Embeddings tab table */
  getEmbeddings: () =>
    request<EmbeddingRecord[]>('/api/admin/embeddings'),

  /** Trigger full re-index of all products */
  reindex: () =>
    request<ReindexResult>('/api/admin/embeddings/reindex', { method: 'POST' }),
}

// ── Debug API ───────────────────────────────────────────────

export interface DebugResult {
  rank:        number
  productName: string
  category:    string
  description: string
  similarity:  number
}

export interface DebugResponse {
  results: DebugResult[]
}

export const debugApi = {
  retrieval: (query: string) =>
    request<DebugResponse>('/api/debug/retrieval', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),
}

// ── Chat Logs API ────────────────────────────────────────────

export interface ChatLogRecord {
  id:           string
  sessionId:    string
  userQuery:    string
  aiResponse:   string
  messageCount: number
  createdAt:    string
}

export const chatLogApi = {
  /** List all chat logs, newest first */
  list: () =>
    request<ChatLogRecord[]>('/api/chat-logs'),

  /** Create a new chat log entry */
  create: (data: { sessionId: string; userQuery: string; aiResponse: string; messageCount?: number }) =>
    request<ChatLogRecord>('/api/chat-logs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /** Delete a chat log by id */
  remove: (id: string) =>
    request<{ message: string; log: ChatLogRecord }>(`/api/chat-logs/${id}`, { method: 'DELETE' }),
}

// ── AI / RAG API ─────────────────────────────────────────────

export const aiApi = {
  /** Run a vector similarity search and return top-K product chunks */
  search: (query: string, topK = 5) =>
    request<SearchResponse>(`/api/ai/search?q=${encodeURIComponent(query)}&k=${topK}`),
}
