import type { Request, Response } from 'express';
import * as service from '../services/ai';
import logger from '../configs/logger';

const MAX_QUERY_CHARS = 2000;
const MAX_HISTORY_MESSAGES = 10;

type HistoryMessage = { role: 'user' | 'assistant'; content: string };

/**
 * History comes from the client, so never trust it: only allow user/assistant roles
 * (otherwise a caller can inject "system" messages), and cap count/size to bound cost.
 */
const sanitizeHistory = (raw: unknown): HistoryMessage[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (m): m is HistoryMessage =>
        !!m &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map(m => ({ role: m.role, content: m.content.slice(0, MAX_QUERY_CHARS) }));
};

const sendEvent = (res: Response, event: string, data: unknown) =>
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

const isOllamaDown = (error: unknown) =>
  error instanceof Error &&
  (error.message?.includes('fetch failed') || (error as any).cause?.code === 'ECONNREFUSED');

export const searchProducts = async (req: Request, res: Response): Promise<void> => {
  const q = req.query.q;
  const query = typeof q === 'string' ? q.trim() : '';
  if (!query) {
    res.status(400).json({ error: 'Query parameter "q" is required' });
    return;
  }

  const topK = Math.min(Math.max(parseInt(req.query.k as string) || 5, 1), 20);

  try {
    const results = await service.searchSimilarProducts(query, topK);
    res.json({ query, results });
  } catch (error) {
    logger.error(error, 'Search error');
    res.status(503).json({
      error: isOllamaDown(error)
        ? 'Embedding model unavailable. Run: ollama serve && ollama pull nomic-embed-text'
        : 'Search failed',
    });
  }
};

export const streamChatResponse = async (req: Request, res: Response): Promise<void> => {
  const { query, history } = (req.body ?? {}) as { query?: unknown; history?: unknown };

  if (typeof query !== 'string' || !query.trim()) {
    res.status(400).json({ error: 'Body field "query" is required' });
    return;
  }
  if (query.length > MAX_QUERY_CHARS) {
    res.status(400).json({ error: `"query" must be at most ${MAX_QUERY_CHARS} characters` });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // stop nginx from buffering the stream
  res.flushHeaders();

  // Cancel the upstream LLM request if the browser closes the tab / aborts the fetch
  const abort = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) abort.abort();
  });

  try {
    for await (const event of service.streamRAGResponse(
      query.trim(),
      sanitizeHistory(history),
      abort.signal
    )) {
      // JSON payloads keep tokens containing newlines from breaking SSE framing
      if (event.type === 'sources') {
        sendEvent(res, 'sources', event.results);
      } else if (event.type === 'policies') {
        sendEvent(res, 'policies', event.results);
      } else if (event.type === 'tool') {
        sendEvent(res, 'tool', event.step);
      } else if (event.type === 'trace') {
        sendEvent(res, 'trace', event.trace);
      } else {
        sendEvent(res, 'token', event.token);
      }
    }
    sendEvent(res, 'done', {});
  } catch (err) {
    if (abort.signal.aborted) {
      logger.debug('Chat stream aborted by client');
    } else {
      logger.error(err, 'Chat stream error');
      sendEvent(res, 'error', { message: 'Chat stream failed' });
    }
  } finally {
    res.end();
  }
};