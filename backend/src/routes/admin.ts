import { Router } from 'express';
import { getAdminStats, getEmbeddingsList, reindexAll } from '../controllers/admin';

const router = Router();

router.get('/stats',               getAdminStats);
router.get('/embeddings',          getEmbeddingsList);
router.post('/embeddings/reindex', reindexAll);

export default router;