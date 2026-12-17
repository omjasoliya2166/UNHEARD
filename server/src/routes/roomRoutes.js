import { Router } from 'express';
import {
  createRoomHandler,
  getRoomHandler,
  joinRoomHandler,
} from '../controllers/roomController.js';
import { requireActor } from '../middleware/auth.js';

const router = Router();

router.post('/', requireActor, createRoomHandler);
router.post('/join', requireActor, joinRoomHandler);
router.get('/:roomId', requireActor, getRoomHandler);

export default router;
