import { httpClient } from '../lib/http-client';
import type { AdminStats, EmbeddingRecord, PolicyInput, PolicyRecord, ReindexResult } from '../types/api';

export const adminService = {
   // Get admin stats (product counts + system health status)
  getStats: () => httpClient.get<AdminStats>('/api/admin/stats'),

   // Get per-product embedding status
  getEmbeddings: () =>
    httpClient.get<EmbeddingRecord[]>('/api/admin/embeddings'),

  // Trigger full re-index of all products and policies
  reindex: () =>
    httpClient.post<ReindexResult>('/api/admin/embeddings/reindex'),

  // Store policies: list with index state, then create / update / delete / re-index one
  getPolicies: () =>
    httpClient.get<PolicyRecord[]>('/api/admin/policies'),

  createPolicy: (data: PolicyInput) =>
    httpClient.post<PolicyRecord>('/api/admin/policies', data),

  updatePolicy: (id: string, data: Partial<PolicyInput>) =>
    httpClient.put<PolicyRecord>(`/api/admin/policies/${id}`, data),

  deletePolicy: (id: string) =>
    httpClient.delete<{ message: string; policy: { id: string; title: string } }>(`/api/admin/policies/${id}`),

  reindexPolicy: (id: string) =>
    httpClient.post<PolicyRecord>(`/api/admin/policies/${id}/reindex`),
};