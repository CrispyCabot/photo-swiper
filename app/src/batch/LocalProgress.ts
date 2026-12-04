import type { Progress } from '@ps/shared';

export interface LocalProgress extends Progress {
  updatedAt: string;
}
