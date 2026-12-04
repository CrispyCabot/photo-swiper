import { z } from 'zod';

export const DecisionSchema = z.enum(['keep', 'delete', 'definitelyKeep', 'definitelyDelete']);
export type Decision = z.infer<typeof DecisionSchema>;

export const isRemoval = (decision: Decision | undefined): boolean =>
  decision === 'delete' || decision === 'definitelyDelete';

export const isFinal = (decision: Decision | undefined): boolean =>
  decision === 'definitelyKeep' || decision === 'definitelyDelete';
