import { Router } from 'express';
import { debugRetrieval } from '../controllers/debug';
import { aiLimiter } from '../middleware/rateLimit';

const router = Router();

router.post('/retrieval', aiLimiter(), debugRetrieval);

export default router;