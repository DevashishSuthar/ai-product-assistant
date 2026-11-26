/**
 * Shared type definitions for the API
 */

// ── Product Types ────────────────────────────────────────────

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  aiDescription?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

export interface ProductWithAI extends Product {
  aiDescription: string;
}

export interface GenerateAIDescriptionRequest {
  productId: string;
  productName: string;
  category?: string;
  currentDescription?: string;
}

export interface GenerateAIDescriptionResponse {
  productId: string;
  aiDescription: string;
  generatedAt: string;
}

// ── Admin Types ──────────────────────────────────────────────

export interface AdminStats {
  totalProducts: number;
  indexedProducts: number;
  pendingProducts: number;
  failedProducts: number;
  indexedPercent: number;
  status: 'healthy' | 'degraded' | 'down';
}

export interface EmbeddingRecord {
  productId: string;
  productName: string;
  category: string;
  status: 'indexed' | 'pending' | 'failed';
  error: string | null;
  dimensions: number | null;
  contentLength: number | null;
}

export interface ReindexResult {
  indexed: number;
  failed: number;
}

// ── Search & Results ─────────────────────────────────────────

export interface SearchResult {
  productId: string;
  productName: string;
  category: string;
  content: string;
  score: number;
}

export type ChatStreamEvent =
  | { type: 'sources'; results: SearchResult[] }
  | { type: 'token'; token: string }
  | { type: 'done' };

export interface SearchResponse {
  query: string;
  results: SearchResult[];
}

// ── Debug Types ──────────────────────────────────────────────

export interface DebugResult {
  rank: number;
  productName: string;
  category: string;
  description: string;
  similarity: number;
}

export interface DebugResponse {
  results: DebugResult[];
}

// ── Chat Log Types ───────────────────────────────────────────

export interface ChatLogRecord {
  id: string;
  sessionId: string;
  userQuery: string;
  aiResponse: string;
  messageCount: number;
  createdAt: string;
}

export type ChatLogInput = Omit<ChatLogRecord, 'id' | 'createdAt'>;

// ── Message Types ───────────────────────────────────────────

export interface MessageSource {
  productId: string;
  productName: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: string;
  sources?: MessageSource[];
  reasoning?: string;
}

export type ChatHistoryMessage = {
  role: 'user' | 'assistant';
  content: string;
};

// ── Error Response ───────────────────────────────────────────

export interface ErrorResponse {
  error: string;
  details?: Record<string, unknown>;
  timestamp?: string;
}
