import { Router } from 'express';
import {
  listReports,
  submitReport,
  updateReport,
} from '../controllers/reportController.js';
import { requireActor, requireAdmin } from '../middleware/auth.js';
import { reportLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/', requireActor, reportLimiter, submitReport);
router.get('/', requireAdmin, listReports);
router.patch('/:reportId', requireAdmin, updateReport);

export default router;
