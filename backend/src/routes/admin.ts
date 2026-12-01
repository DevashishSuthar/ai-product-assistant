import { Router } from 'express';
import { getAdminStats, getEmbeddingsList, getPoliciesList, reindexAll } from '../controllers/admin';
import { createPolicy, deletePolicy, reindexPolicy, updatePolicy } from '../controllers/policy';

const router = Router();

router.get('/stats',               getAdminStats);
router.get('/embeddings',          getEmbeddingsList);
router.post('/embeddings/reindex', reindexAll);

router.get('/policies',                getPoliciesList);
router.post('/policies',               createPolicy);
router.put('/policies/:id',            updatePolicy);
router.delete('/policies/:id',         deletePolicy);
router.post('/policies/:id/reindex',   reindexPolicy);

export default router;