import { httpClient } from '../lib/http-client';
import type { AdminStats, EmbeddingRecord, ReindexResult } from '../types/api';

export const adminService = {
   // Get admin stats (product counts + system health status)
  getStats: () => httpClient.get<AdminStats>('/api/admin/stats'),

   // Get per-product embedding status
  getEmbeddings: () =>
    httpClient.get<EmbeddingRecord[]>('/api/admin/embeddings'),

   // Trigger full re-index of all products
  reindex: () =>
    httpClient.post<ReindexResult>('/api/admin/embeddings/reindex'),
};
