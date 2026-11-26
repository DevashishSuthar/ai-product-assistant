import type { Request, Response } from 'express';
import * as aiService from '../services/ai';
import logger from '../configs/logger';

export const debugRetrieval = async (req: Request, res: Response) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (!query) {
    return res.status(400).json({ error: 'query is required' });
  }
  try {
    const chunks = await aiService.searchSimilarProducts(query, 5);
    const results = chunks.map((c, i) => ({
      rank:        i + 1,
      productName: c.productName,
      category:    c.category,
      description: c.content,
      similarity:  c.score,
    }));
    res.json({ results });
  } catch (error) {
    logger.error(error, 'Retrieval error');
    const isOllama = error instanceof Error && (error.message?.includes('fetch failed') || (error as any).cause?.code === 'ECONNREFUSED');
    res.status(503).json({
      error: isOllama
        ? 'Embedding model unavailable. Run: ollama serve && ollama pull nomic-embed-text'
        : 'Retrieval failed',
    });
  }
};
