import { z } from 'zod';
import { ROLES, TOPICS } from '../utils/topics.js';

export const createSessionSchema = z.object({
  role: z.enum(ROLES).optional().default('guest'),
  selectedTopics: z.array(z.enum(TOPICS)).max(11).optional().default([]),
  anonymousName: z.string().trim().min(2).max(40).optional(),
});

export const updateSessionSchema = z.object({
  anonymousName: z.string().trim().min(2).max(40).optional(),
  role: z.enum(ROLES).optional(),
  selectedTopics: z.array(z.enum(TOPICS)).max(11).optional(),
  preferences: z
    .object({
      voiceModEnabled: z.boolean().optional(),
      voiceModIntensity: z.number().min(0).max(100).optional(),
      voiceModPreset: z.enum(['warm_lower', 'clear_higher', 'soft_radio']).optional(),
      preferredMicId: z.string().max(200).optional(),
      relayOnly: z.boolean().optional(),
    })
    .optional(),
});
