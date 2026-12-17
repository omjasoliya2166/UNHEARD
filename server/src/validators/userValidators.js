import { z } from 'zod';
import { ROLES, TOPICS } from '../utils/topics.js';

export const updateUserSchema = z.object({
  preferences: z
    .object({
      anonymousName: z.string().trim().min(2).max(40).optional(),
      preferredRole: z.enum(ROLES).optional(),
      selectedTopics: z.array(z.enum(TOPICS)).max(11).optional(),
      voiceModEnabled: z.boolean().optional(),
      voiceModIntensity: z.number().min(0).max(100).optional(),
      voiceModPreset: z.enum(['warm_lower', 'clear_higher', 'soft_radio']).optional(),
      preferredMicId: z.string().max(200).optional(),
      relayOnly: z.boolean().optional(),
    })
    .optional(),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'suspended', 'banned']),
});

export const updateGuidelinesSchema = z.object({
  title: z.string().trim().min(3).max(120),
  items: z.array(z.string().trim().min(5).max(500)).min(1).max(20),
});
