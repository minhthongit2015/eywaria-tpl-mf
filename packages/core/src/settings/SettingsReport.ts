import type { SettingsLayerView } from './SettingsLayerView';
import type { SettingView } from './SettingView';

/** Every setting and every layer, as `settings explain` and the Settings page show them. */
export interface SettingsReport {
  readonly layers: readonly SettingsLayerView[];
  readonly settings: readonly SettingView[];
  /** What layers said that was not used: a misspelt name, a value of the wrong kind. */
  readonly issues: readonly string[];
}
