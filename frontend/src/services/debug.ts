import { httpClient } from '../lib/http-client';
import type { DebugResponse } from '../types/api';

export const debugService = {
   // Debug vector retrieval for a query
  retrieval: (query: string) =>
    httpClient.post<DebugResponse>('/api/debug/retrieval', { query }),
};
