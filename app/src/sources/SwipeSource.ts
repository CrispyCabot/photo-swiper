import type { LibraryAccess } from './LibraryAccess.js';
import type { ManualRemoval } from './ManualRemoval.js';
import type { MediaVariant } from './MediaVariant.js';
import type { PickerAccess } from './PickerAccess.js';
import type { RemovalResult } from './RemovalResult.js';
import type { SourceItem } from './SourceItem.js';

export interface SwipeSource {
  key: string;
  name: string;
  itemNoun: { one: string; many: string };
  groupingGapMs: number;
  removalNeedsNetwork: boolean;
  library?: LibraryAccess;
  picker?: PickerAccess;
  manualRemoval?: ManualRemoval;
  fetchMedia(item: SourceItem, variant: MediaVariant): Promise<Blob>;
  remove?(items: SourceItem[]): Promise<RemovalResult>;
  release?(items: SourceItem[]): Promise<void>;
}
