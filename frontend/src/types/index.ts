/**
 * UI & Component Types
 */

export type AdminTab = 'overview' | 'products' | 'embeddings' | 'logs' | 'debug';

/**
 * Component-specific types
 */
export interface RetrievalChunk {
  productId: string;
  productName: string;
  content: string;
  score: number;
}

/**
 * Re-export all API types for convenience
 */
export type {
  ChatMessage,
  MessageSource,
  ChatLogRecord,
  Product,
  AdminStats,
  SearchResult,
  DebugResult
} from './api';