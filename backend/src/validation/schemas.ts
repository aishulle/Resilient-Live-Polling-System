import { z } from 'zod';

export const registerSessionSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
  displayName: z.string().min(1, 'Display name is required').max(50, 'Display name must be 50 characters or less'),
});

export const createPollSchema = z.object({
  question: z.string().min(1, 'Question is required').max(500, 'Question must be 500 characters or less'),
  options: z.array(z.string().min(1, 'Option cannot be empty')).min(2, 'Poll must have at least 2 options').max(6, 'Poll must have at most 6 options'),
  durationSeconds: z.number().int().min(1, 'Duration must be at least 1 second').max(60, 'Duration cannot exceed 60 seconds'),
});

export const voteSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
  optionId: z.string().min(1, 'Option ID is required'),
});

export const getCurrentPollSchema = z.object({
  sessionId: z.string().optional(),
});

export const pollHistorySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type RegisterSessionInput = z.infer<typeof registerSessionSchema>;
export type CreatePollInput = z.infer<typeof createPollSchema>;
export type VoteInput = z.infer<typeof voteSchema>;
export type GetCurrentPollInput = z.infer<typeof getCurrentPollSchema>;
export type PollHistoryInput = z.infer<typeof pollHistorySchema>;
