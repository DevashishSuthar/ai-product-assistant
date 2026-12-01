import type { Request, Response } from 'express';
import * as service from '../services/policy';
import logger from '../configs/logger';
import { isUniqueViolation } from '../utils/dbErrors';
import { isUuid, parsePolicyInput } from '../utils/validation';

const SLUG_CONSTRAINT = 'policies_slug_unique';

const isOllamaDown = (error: unknown) =>
  error instanceof Error &&
  (error.message?.includes('fetch failed') || (error as any).cause?.code === 'ECONNREFUSED');

export const createPolicy = async (req: Request, res: Response): Promise<void> => {
  const { data, error } = parsePolicyInput(req.body);
  if (error) { res.status(400).json({ error }); return; }

  try {
    // 201 even if embedding failed: the policy is saved, and its embeddingStatus says "failed"
    res.status(201).json(await service.createPolicy(data!));
  } catch (err) {
    if (isUniqueViolation(err, SLUG_CONSTRAINT)) {
      res.status(409).json({ error: 'That slug is already used by another policy', field: 'slug' });
      return;
    }
    logger.error(err, 'Error creating policy');
    res.status(500).json({ error: 'Failed to create policy' });
  }
};

export const updatePolicy = async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;
  if (!isUuid(id)) { res.status(400).json({ error: 'Invalid policy id' }); return; }

  const { data, error } = parsePolicyInput(req.body, { partial: true });
  if (error) { res.status(400).json({ error }); return; }

  try {
    const policy = await service.updatePolicy(id, data!);
    if (!policy) { res.status(404).json({ error: 'Policy not found' }); return; }
    res.json(policy);
  } catch (err) {
    logger.error(err, 'Error updating policy');
    res.status(500).json({ error: 'Failed to update policy' });
  }
};

export const deletePolicy = async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;
  if (!isUuid(id)) { res.status(400).json({ error: 'Invalid policy id' }); return; }

  try {
    const policy = await service.deletePolicy(id);
    if (!policy) { res.status(404).json({ error: 'Policy not found' }); return; }
    res.json({ message: 'Policy deleted', policy });
  } catch (err) {
    logger.error(err, 'Error deleting policy');
    res.status(500).json({ error: 'Failed to delete policy' });
  }
};

export const reindexPolicy = async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;
  if (!isUuid(id)) { res.status(400).json({ error: 'Invalid policy id' }); return; }

  try {
    const policy = await service.reindexPolicy(id);
    if (!policy) { res.status(404).json({ error: 'Policy not found' }); return; }
    res.json(policy);
  } catch (err) {
    logger.error(err, 'Error re-indexing policy');
    res.status(isOllamaDown(err) ? 503 : 500).json({
      error: isOllamaDown(err)
        ? 'Embedding model unavailable. Run: ollama serve && ollama pull nomic-embed-text'
        : 'Re-index failed',
    });
  }
};
