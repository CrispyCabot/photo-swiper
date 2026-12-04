import type { SwipeCursor } from '@ps/shared';
import type { SourcePage } from './SourcePage.js';

export interface LibraryAccess {
  listAfter(cursor: SwipeCursor | null, limit: number): Promise<SourcePage>;
}
