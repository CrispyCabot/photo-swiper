import type { SwipeCursor } from '@ps/shared';
import type { MediaVariant } from './MediaVariant.js';
import type { RemovalResult } from './RemovalResult.js';
import type { SourceAvailability } from './SourceAvailability.js';
import type { SourceItem } from './SourceItem.js';
import type { SourcePage } from './SourcePage.js';

export interface SwipeSource {
  key: string;
  name: string;
  itemNoun: { one: string; many: string };
  groupingGapMs: number;
  removalNeedsNetwork: boolean;
  availability(): Promise<SourceAvailability>;
  connect(): Promise<void>;
  listAfter(cursor: SwipeCursor | null, limit: number): Promise<SourcePage>;
  fetchMedia(item: SourceItem, variant: MediaVariant): Promise<Blob>;
  remove(items: SourceItem[]): Promise<RemovalResult>;
}
