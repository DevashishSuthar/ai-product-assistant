import type { Request, Response } from 'express';
import * as service from '../services/admin';
import * as policyService from '../services/policy';
import logger from '../configs/logger';

export const getAdminStats = async (_req: Request, res: Response): Promise<void> => {
  try {
    const stats = await service.getAdminStats();
    res.json(stats);
  } catch (error) {
    logger.error(error, 'Error fetching admin stats');
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
};

export const getEmbeddingsList = async (_req: Request, res: Response): Promise<void> => {
  try {
    const list = await service.getEmbeddingsList();
    res.json(list);
  } catch (error) {
    logger.error(error, 'Error fetching embeddings list');
    res.status(500).json({ error: 'Failed to fetch embeddings' });
  }
};

export const reindexAll = async (_req: Request, res: Response): Promise<void> => {
  try {
    const result = await service.reindexAll();
    res.json(result);
  } catch (error) {
    if (error instanceof service.ReindexInProgressError) {
      res.status(409).json({ error: 'A re-index is already running' });
      return;
    }
    logger.error(error, 'Error during reindex');
    res.status(500).json({ error: 'Reindex failed' });
  }
};

export const getPoliciesList = async (_req: Request, res: Response): Promise<void> => {
  try {
    const list = await policyService.listPolicies();
    res.json(list);
  } catch (error) {
    logger.error(error, 'Error fetching policies');
    res.status(500).json({ error: 'Failed to fetch policies' });
  }
};