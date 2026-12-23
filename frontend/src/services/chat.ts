import { httpClient } from '../lib/http-client';
import type { ChatHistoryMessage, ChatStreamEvent } from '../types/api';

const parseFrame = (frame: string): ChatStreamEvent | null => {
  let name = '';
  let data = '';
  for (const line of frame.split('\n')) {
    if (line.startsWith('event: ')) name = line.slice(7);
    else if (line.startsWith('data: ')) data += line.slice(6);
  }
  if (!name) return null;
  const payload = data ? JSON.parse(data) : undefined;
  if (name === 'sources') return { type: 'sources', results: payload };
  if (name === 'policies') return { type: 'policies', results: payload };
  if (name === 'tool') return { type: 'tool', step: payload };
  if (name === 'token') return { type: 'token', token: payload };
  if (name === 'done') return { type: 'done' };
  if (name === 'error') throw new Error(payload?.message ?? 'Stream error from server');
  return null;
};

export const chatService = {
  // Send a chat message and stream typed events: sources first, then tool steps and tokens, then done
  async *streamChat(
    query: string,
    history?: ChatHistoryMessage[],
    signal?: AbortSignal
  ): AsyncGenerator<ChatStreamEvent, void, unknown> {
    // Network chunks can split an SSE frame in two, so buffer until a blank line
    let buffer = '';
    for await (const chunk of httpClient.stream('/api/ai/chat', { query, history }, { signal })) {
      buffer += chunk;
      const frames = buffer.split('\n\n');
      buffer = frames.pop() ?? '';
      for (const frame of frames) {
        const event = parseFrame(frame);
        if (event) yield event;
      }
    }
  },
};