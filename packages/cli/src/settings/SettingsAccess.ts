import type { SettingsReport, SettingView } from '@eywaria-tpl-mf/core';

/** The settings, reached through the running daemon or, when none runs, opened from their files. */
export interface SettingsAccess {
  /** Whether a daemon is running: a key it reads only at start then waits for its restart. */
  readonly running: boolean;
  explain(): Promise<SettingsReport>;
  set(layer: string, path: string, value: unknown): Promise<SettingView>;
  unset(layer: string, path: string): Promise<SettingView>;
  close(): void;
}
