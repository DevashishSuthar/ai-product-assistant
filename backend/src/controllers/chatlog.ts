import type { Request, Response } from 'express';
import * as service from '../services/chatlog';
import logger from '../configs/logger';
import { isUuid } from '../utils/validation';

export const listChatLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const limit  = Math.min(Math.max(parseInt(req.query.limit as string) || 100, 1), 500);
    const offset = Math.max(parseInt(req.query.offset as string) || 0, 0);
    const logs = await service.getAllChatLogs(limit, offset);
    res.json(logs);
  } catch (error) {
    logger.error(error, 'Error fetching chat logs');
    res.status(500).json({ error: 'Failed to fetch chat logs' });
  }
};

export const getChatLog = async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;
  if (!isUuid(id)) { res.status(400).json({ error: 'Invalid chat log id' }); return; }

  try {
    const log = await service.getChatLogById(id);
    if (!log) { res.status(404).json({ error: 'Chat log not found' }); return; }
    res.json(log);
  } catch (error) {
    logger.error(error, 'Error fetching chat log');
    res.status(500).json({ error: 'Failed to fetch chat log' });
  }
};

export const createChatLog = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId, userQuery, aiResponse, messageCount } = (req.body ?? {}) as {
      sessionId: string;
      userQuery: string;
      aiResponse: string;
      messageCount?: number;
    };
    if (
      typeof sessionId !== 'string' || !sessionId.trim() ||
      typeof userQuery !== 'string' || !userQuery.trim() ||
      typeof aiResponse !== 'string' || !aiResponse.trim()
    ) {
      res.status(400).json({ error: 'sessionId, userQuery, and aiResponse are required' });
      return;
    }
    const log = await service.createChatLog({
      sessionId,
      userQuery,
      aiResponse,
      messageCount: Number.isInteger(messageCount) ? messageCount : 1,
    });
    res.status(201).json(log);
  } catch (error) {
    logger.error(error, 'Error creating chat log');
    res.status(500).json({ error: 'Failed to create chat log' });
  }
};

export const deleteChatLog = async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;
  if (!isUuid(id)) { res.status(400).json({ error: 'Invalid chat log id' }); return; }

  try {
    const log = await service.deleteChatLog(id);
    if (!log) { res.status(404).json({ error: 'Chat log not found' }); return; }
    res.json({ message: 'Chat log deleted', log });
  } catch (error) {
    logger.error(error, 'Error deleting chat log');
    res.status(500).json({ error: 'Failed to delete chat log' });
  }
};
