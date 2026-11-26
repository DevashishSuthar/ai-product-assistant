import { Router } from 'express';
import { searchProducts, streamChatResponse } from '../controllers/ai';
import { aiLimiter } from '../middleware/rateLimit';

const router = Router();

router.use(aiLimiter());

router.get('/search', searchProducts);
router.post('/chat', streamChatResponse);

export default router;