import { Router } from 'express';
import { listChatLogs, getChatLog, createChatLog, deleteChatLog } from '../controllers/chatlog';

const router = Router();

router.get('/',     listChatLogs);
router.get('/:id',  getChatLog);
router.post('/',    createChatLog);
router.delete('/:id', deleteChatLog);

export default router;