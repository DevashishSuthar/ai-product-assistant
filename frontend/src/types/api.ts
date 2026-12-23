/**
 * Shared type definitions for the API
 */

// Product Types

export type ProductStatus = 'active' | 'draft';

export type EmbeddingStatus = 'pending' | 'indexed' | 'failed';

/** Units in stock per size, e.g. { S: 12, M: 0 }. Empty object = stock not tracked. */
export type SizeStock = Record<string, number>;


/** One product photo. `url` is the full-size image, `thumbUrl` a ~400px version for lists and cards. */
export interface ProductImage {
  id: string;
  url: string;
  thumbUrl: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  price: number;
  color: string | null;
  fit: string | null;
  material: string | null;
  sizeStock: SizeStock;
  /** Main image first. Managed through the image endpoints, not through ProductInput. */
  images: ProductImage[];
  status: ProductStatus;
  embeddingStatus?: EmbeddingStatus;
  aiDescription?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** What the admin form sends. Empty strings clear the optional text fields on the server. */
export interface ProductInput {
  sku: string;
  name: string;
  description: string;
  category: string;
  price: number;
  color: string;
  fit: string;
  material: string;
  sizeStock: SizeStock;
  status: ProductStatus;
}

/** Response of GET /api/products?page=&limit= */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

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

// Admin Types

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

/** One store policy plus its index state (GET /api/admin/policies). The vector itself is never sent. */
export interface PolicyRecord {
  id: string;
  slug: string;
  type: string;
  title: string;
  summary: string;
  content: string;
  status: 'active' | 'draft';
  /** pending -> indexed | failed, same lifecycle as products */
  embeddingStatus: EmbeddingStatus;
  embeddingError: string | null;
  /** a vector exists (possibly outdated if embeddingStatus is not 'indexed'); the chat uses it */
  hasEmbedding: boolean;
  dimensions: number | null;
  createdAt: string;
  updatedAt: string;
}

/** Body for POST (all fields) and PUT (slug is ignored: it is fixed after creation). */
export interface PolicyInput {
  slug?: string;
  type: string;
  title: string;
  summary: string;
  content: string;
  status: 'active' | 'draft';
}

export interface ReindexResult {
  /** totals across products and policies */
  indexed: number;
  failed: number;
  products?: { indexed: number; failed: number };
  policies?: { indexed: number; failed: number };
}

// Search & Results

export interface SearchResult {
  productId: string;
  productName: string;
  category: string;
  content: string;
  score: number;
}

/** A store policy (returns, shipping, sizing, ...) the answer was grounded in. */
export interface PolicySource {
  slug: string;
  type: string;
  title: string;
  score: number;
}

/** One lookup the assistant made while answering (live stock, filtered search, compare). */
export interface ToolStep {
  id: string;
  name: string;
  /** Human text, e.g. "Checking stock: Cargo Pants (size M)". */
  label: string;
  status: 'running' | 'done' | 'error';
  summary?: string;
}

export type ChatStreamEvent =
  | { type: 'sources'; results: SearchResult[] }
  | { type: 'policies'; results: PolicySource[] }
  | { type: 'tool'; step: ToolStep }
  | { type: 'token'; token: string }
  | { type: 'done' };

// Debug Types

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

// Chat Log Types

export interface ChatLogRecord {
  id: string;
  sessionId: string;
  userQuery: string;
  aiResponse: string;
  messageCount: number;
  createdAt: string;
}

export type ChatLogInput = Omit<ChatLogRecord, 'id' | 'createdAt'>;

// Message Types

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
  policies?: PolicySource[];
  /** Lookups the assistant ran for this answer, in order. */
  steps?: ToolStep[];
  reasoning?: string;
  /** The request failed before any text arrived. Kept out of the history sent back to the model. */
  failed?: boolean;
}

export type ChatHistoryMessage = {
  role: 'user' | 'assistant';
  content: string;
};

// Error Response

export interface ErrorResponse {
  error: string;
  details?: Record<string, unknown>;
  timestamp?: string;
}