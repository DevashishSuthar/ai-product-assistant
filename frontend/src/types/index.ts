/**
 * UI & Component Types
 */

export type AdminTab = 'overview' | 'products' | 'policies' | 'embeddings' | 'logs' | 'debug';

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
  PolicySource,
  ToolStep,
  DebugResult
} from './api';