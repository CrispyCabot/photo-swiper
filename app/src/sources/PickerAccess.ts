import type { PickerConnection } from './PickerConnection.js';
import type { PickSession } from './PickSession.js';
import type { SourceItem } from './SourceItem.js';

export interface PickerAccess {
  connection(): Promise<PickerConnection>;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  start(maxItems: number): Promise<PickSession>;
  isDone(session: PickSession): Promise<boolean>;
  items(session: PickSession): Promise<SourceItem[]>;
}
