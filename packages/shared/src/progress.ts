import { z } from 'zod';

export const SourceKeySchema = z.string().regex(/^[a-z0-9][a-z0-9:_-]{0,79}$/);

export const SwipeCursorSchema = z.object({ time: z.number().int(), id: z.string().min(1).max(500) });

export const ProgressSchema = z.object({
  cursor: SwipeCursorSchema.nullable(),
  /** How many times the source has been gone through from oldest to newest. */
  laps: z.number().int().min(0),
});
export type Progress = z.infer<typeof ProgressSchema>;

export const EMPTY_PROGRESS: Progress = { cursor: null, laps: 0 };

export const BatchResultSchema = z.object({
  progress: ProgressSchema,
  reviewed: z.number().int().min(0).max(10_000),
  kept: z.number().int().min(0).max(10_000),
  removed: z.number().int().min(0).max(10_000),
  bytesFreed: z.number().int().min(0),
});
export type BatchResult = z.infer<typeof BatchResultSchema>;

export const StatsSchema = z.object({
  batches: z.number().int(),
  reviewed: z.number().int(),
  kept: z.number().int(),
  removed: z.number().int(),
  bytesFreed: z.number().int(),
  lastBatchAt: z.string().nullable(),
});
export type Stats = z.infer<typeof StatsSchema>;

export const EMPTY_STATS: Stats = { batches: 0, reviewed: 0, kept: 0, removed: 0, bytesFreed: 0, lastBatchAt: null };
