import type { Request, Response } from 'express';
import * as service from '../services/admin';

export const getStats = async (_req: Request, res: Response): Promise<void> => {
  try {
    const stats = await service.getAdminStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
};

export const getEmbeddings = async (_req: Request, res: Response): Promise<void> => {
  try {
    const list = await service.getEmbeddingsList();
    res.json(list);
  } catch (error) {
    console.error('Error fetching embeddings list:', error);
    res.status(500).json({ error: 'Failed to fetch embeddings' });
  }
};

export const reindex = async (_req: Request, res: Response): Promise<void> => {
  try {
    const result = await service.reindexAll();
    res.json(result);
  } catch (error) {
    console.error('Error during reindex:', error);
    res.status(500).json({ error: 'Reindex failed' });
  }
};
