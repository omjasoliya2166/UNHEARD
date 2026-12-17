import { Router } from 'express';
import {
  createAnonymousSession,
  deleteMySession,
  getMySession,
  updateMySession,
} from '../controllers/sessionController.js';
import { requireActor } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/', authLimiter, createAnonymousSession);
router.get('/me', requireActor, getMySession);
router.patch('/me', requireActor, updateMySession);
router.delete('/me', requireActor, deleteMySession);

export default router;
