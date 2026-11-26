import type { Request, Response } from 'express';
import * as service from '../services/ai';

export const search = async (req: Request, res: Response): Promise<void> => {
  const query = req.query.q?.trim();
  if (!query) {
    res.status(400).json({ error: 'Query parameter "q" is required' });
    return;
  }

  const topK = Math.min(parseInt(req.query.k as string) || 5, 20);

  try {
    const results = await service.searchSimilarProducts(query, topK);
    res.json({ query, results });
  } catch (error) {
    console.error('Search error:', error);
    const isOllama = error.message?.includes('fetch failed') || error.cause?.code === 'ECONNREFUSED';
    res.status(503).json({
      error: isOllama
        ? 'Embedding model unavailable. Run: ollama serve && ollama pull nomic-embed-text'
        : 'Search failed',
    });
  }
};

export const chat = async (req: Request, res: Response): Promise<void> => {
  const { query, history = [] } = req.body as {
    query: string;
    history: { role: 'user' | 'assistant'; content: string }[];
  };

  if (!query?.trim()) {
    res.status(400).json({ error: 'Body field "query" is required' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    const stream = await service.generateRAGResponse(query.trim(), history);
    const reader = stream.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const token = decoder.decode(value);
      res.write(`data: ${token}\n\n`);
    }

    res.write('data: [DONE]\n\n');
  } catch (err) {
    console.error('Chat stream error:', err);
    res.write('data: [ERROR]\n\n');
  } finally {
    res.end();
  }
};
