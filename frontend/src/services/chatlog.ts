import { httpClient } from '../lib/http-client';
import type { ChatLogRecord, ChatLogInput } from '../types/api';

export const chatLogService = {
  // List chat logs (newest first), paged
  list: (limit = 50, offset = 0) =>
    httpClient.get<ChatLogRecord[]>(`/api/chat-logs?limit=${limit}&offset=${offset}`),

  // Create a new chat log entry
  create: (data: ChatLogInput) =>
    httpClient.post<ChatLogRecord>('/api/chat-logs', data),

  // Delete a chat log by ID
  delete: (id: string) =>
    httpClient.delete<{ message: string; log: ChatLogRecord }>(
      `/api/chat-logs/${id}`
    ),
};
