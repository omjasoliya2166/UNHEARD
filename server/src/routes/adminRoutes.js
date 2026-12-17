import { Router } from 'express';
import {
  getDashboard,
  getGuidelines,
  listUsers,
  updateGuidelines,
  updateUserStatus,
} from '../controllers/adminController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard', requireAdmin, getDashboard);
router.get('/users', requireAdmin, listUsers);
router.patch('/users/:userId/status', requireAdmin, updateUserStatus);
router.get('/guidelines', getGuidelines);
router.put('/guidelines', requireAdmin, updateGuidelines);

export default router;
