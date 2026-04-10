import { Router } from 'express';
import * as controller from '../controllers/ai';

const router = Router();

router.get('/search', controller.search);
router.post('/chat', controller.chat);

export default router;