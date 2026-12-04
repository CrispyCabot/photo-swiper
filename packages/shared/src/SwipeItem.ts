import type { SwipeItemKind } from './SwipeItemKind.js';

export interface SwipeItem {
  id: string;
  /** Milliseconds since the epoch; batches run oldest to newest by this. */
  time: number;
  kind: SwipeItemKind;
  title?: string;
  subtitle?: string;
  mimeType?: string;
  bytes?: number;
  durationMs?: number;
  width?: number;
  height?: number;
}
