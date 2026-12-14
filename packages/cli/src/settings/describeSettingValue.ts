import { describeSettingsPlace, formatSettingValue, type SettingView } from '@eywaria-tpl-mf/core';

/**
 * What a setting resolves to and what decides it, to follow "<path> is": `4410, the default`,
 * `false, from your settings (<file>)`, `not set`, or `not set: this workspace's settings (<file>)
 * removes it`. A value the reader did not type is always said with where it came from.
 */
export function describeSettingValue(view: SettingView): string {
  const deciding = [...view.contributions]
    .reverse()
    .find((contribution) => contribution.layer === view.decidedBy);
  if (view.value === undefined) {
    return deciding === undefined || deciding.layer === 'defaults'
      ? 'not set'
      : `not set: ${describeSettingsPlace(deciding)} removes it`;
  }
  const value = formatSettingValue(view.value);
  return deciding === undefined || deciding.layer === 'defaults'
    ? `${value}, the default`
    : `${value}, from ${describeSettingsPlace(deciding)}`;
}
