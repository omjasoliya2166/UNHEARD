import { z } from 'zod';
import { TOPICS } from '../utils/topics.js';

export const createRoomSchema = z.object({
  topic: z.enum(TOPICS).optional().default('General Conversation'),
});

export const joinRoomSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .min(6, 'Invitation code is required')
    .max(20, 'Invalid invitation code'),
});
