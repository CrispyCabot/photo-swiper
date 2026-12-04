import type { SourceItem } from './SourceItem.js';

export interface SourcePage {
  items: SourceItem[];
  exhausted: boolean;
}
