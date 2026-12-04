import { z } from 'zod';

export const MIN_BATCH_SIZE = 5;
export const MAX_BATCH_SIZE = 500;
export const DEFAULT_BATCH_SIZE = 20;
export const BATCH_SIZE_PRESETS = [10, 20, 50, 100, 200, 500] as const;
/** Batches above this size get a storage warning before they download. */
export const LARGE_BATCH_SIZE = 100;

export const ReminderFrequencySchema = z.enum(['off', 'daily', 'weekly', 'monthly']);
export type ReminderFrequency = z.infer<typeof ReminderFrequencySchema>;

export const SettingsSchema = z.object({
  batchSize: z.number().int().min(MIN_BATCH_SIZE).max(MAX_BATCH_SIZE),
  reminderFrequency: ReminderFrequencySchema,
  /** Local hour of day, 0-23. */
  reminderHour: z.number().int().min(0).max(23),
});
export type Settings = z.infer<typeof SettingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  batchSize: DEFAULT_BATCH_SIZE,
  reminderFrequency: 'daily',
  reminderHour: 19,
};
