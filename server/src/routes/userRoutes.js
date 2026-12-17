import { Router } from 'express';
import {
  deleteAccount,
  getProfile,
  updateProfile,
} from '../controllers/userController.js';
import { requireRegisteredUser } from '../middleware/auth.js';

const router = Router();

router.get('/me', requireRegisteredUser, getProfile);
router.patch('/me', requireRegisteredUser, updateProfile);
router.delete('/me', requireRegisteredUser, deleteAccount);

export default router;
