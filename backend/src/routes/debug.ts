import { Router } from 'express';
import * as controller from '../controllers/debug';

const router = Router();

router.post('/retrieval', controller.retrieval);

export default router;