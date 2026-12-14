import type { SettingAdjustedElsewhere } from './SettingAdjustedElsewhere';

/**
 * The settings this app has a person change on another view, by path - **where an app names one**.
 * Settings draws each as a row naming the layers that hold it, with a link per thing it holds,
 * instead of a chooser away from what it decides. This template has none: a value whose effect is
 * drawn on another view (a hosted thing's on/off, say) is added here with that view's address.
 */
export const SETTINGS_ADJUSTED_ELSEWHERE: Readonly<Record<string, SettingAdjustedElsewhere>> =
  Object.freeze({});
