import { Router } from 'express';
import { getPublicConfig, getRtcConfig } from '../controllers/configController.js';
import { requireActor } from '../middleware/auth.js';

const router = Router();

router.get('/public', getPublicConfig);
router.get('/rtc', requireActor, getRtcConfig);

export default router;
