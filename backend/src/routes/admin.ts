import { Router } from 'express';
import * as controller from '../controllers/admin';

const router = Router();

router.get('/stats',               controller.getStats);
router.get('/embeddings',          controller.getEmbeddings);
router.post('/embeddings/reindex', controller.reindex);

export default router;