import type { Request, Response } from 'express';
import * as service from '../services/chatlog';

export const getAll = async (_req: Request, res: Response): Promise<void> => {
  try {
    const logs = await service.getAllChatLogs();
    res.json(logs);
  } catch (error) {
    console.error('Error fetching chat logs:', error);
    res.status(500).json({ error: 'Failed to fetch chat logs' });
  }
};

export const getById = async (req: Request, res: Response): Promise<void> => {
  try {
    const log = await service.getChatLogById(req.params.id as string);
    if (!log) { res.status(404).json({ error: 'Chat log not found' }); return; }
    res.json(log);
  } catch (error) {
    console.error('Error fetching chat log:', error);
    res.status(500).json({ error: 'Failed to fetch chat log' });
  }
};

export const create = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId, userQuery, aiResponse, messageCount } = req.body as {
      sessionId: string;
      userQuery: string;
      aiResponse: string;
      messageCount?: number;
    };
    if (!sessionId?.trim() || !userQuery?.trim() || !aiResponse?.trim()) {
      res.status(400).json({ error: 'sessionId, userQuery, and aiResponse are required' });
      return;
    }
    const log = await service.createChatLog({
      sessionId,
      userQuery,
      aiResponse,
      messageCount: messageCount ?? 1,
    });
    res.status(201).json(log);
  } catch (error) {
    console.error('Error creating chat log:', error);
    res.status(500).json({ error: 'Failed to create chat log' });
  }
};

export const remove = async (req: Request, res: Response): Promise<void> => {
  try {
    const log = await service.deleteChatLog(req.params.id as string);
    if (!log) { res.status(404).json({ error: 'Chat log not found' }); return; }
    res.json({ message: 'Chat log deleted', log });
  } catch (error) {
    console.error('Error deleting chat log:', error);
    res.status(500).json({ error: 'Failed to delete chat log' });
  }
};
