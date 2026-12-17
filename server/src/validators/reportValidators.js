import { z } from 'zod';
import { REPORT_REASONS } from '../utils/topics.js';

export const createReportSchema = z.object({
  reportedSessionId: z.string().trim().min(3).max(100),
  roomId: z.string().trim().min(3).max(100),
  reason: z.enum(REPORT_REASONS),
  description: z.string().trim().max(1000).optional().default(''),
});

export const updateReportSchema = z.object({
  status: z.enum(['pending', 'reviewed', 'resolved', 'dismissed']),
  adminNotes: z.string().trim().max(1000).optional(),
});
