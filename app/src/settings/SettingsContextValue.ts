import type { Settings } from '@ps/shared';

export interface SettingsContextValue {
  settings: Settings;
  loaded: boolean;
  save: (settings: Settings) => Promise<void>;
  reminderStatus: string | null;
}
