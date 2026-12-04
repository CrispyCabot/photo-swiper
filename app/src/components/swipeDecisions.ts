import type { Decision } from '@ps/shared';
import type { SwipeDirection } from './SwipeDirection.js';

export const DECISION_FOR: Record<SwipeDirection, Decision> = {
  left: 'delete',
  right: 'keep',
  up: 'definitelyKeep',
  down: 'definitelyDelete',
};

export const DECISION_LABEL: Record<Decision, string> = {
  delete: 'Delete',
  keep: 'Keep',
  definitelyKeep: 'Definitely keep',
  definitelyDelete: 'Definitely delete',
};
