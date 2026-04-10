import type { Request, Response } from 'express';
import * as aiService from '../services/ai';

export const retrieval = async (req: Request, res: Response) => {
  const { query } = req.body;
  if (!query?.trim()) {
    return res.status(400).json({ error: 'query is required' });
  }
  try {
    const chunks = await aiService.searchSimilarProducts(query.trim(), 5);
    const results = chunks.map((c, i) => ({
      rank:        i + 1,
      productName: c.productName,
      category:    c.category,
      description: c.content,
      similarity:  c.score,
    }));
    res.json({ results });
  } catch (error) {
    console.error('Retrieval error:', error);
    const isOllama = error.message?.includes('fetch failed') || error.cause?.code === 'ECONNREFUSED';
    res.status(503).json({
      error: isOllama
        ? 'Embedding model unavailable. Run: ollama serve && ollama pull nomic-embed-text'
        : 'Retrieval failed',
    });
  }
};
