import type { ActionSetting } from '@eywaria-libs/ui-prebuilt/patterns';
import type { SettingView } from '@eywaria-tpl-mf/core';
import type { SettingAdjustedElsewhere } from './SettingAdjustedElsewhere';

/**
 * A setting changed on another view, as the settings row draws it: a button to that view in place
 * of a chooser. It holds no value, so the draft, the dirty set and every reset skip it.
 */
export function toElsewhereDefinition(
  setting: SettingView,
  elsewhere: SettingAdjustedElsewhere,
  open: (href: string) => void,
): ActionSetting {
  return {
    id: setting.path,
    label: setting.path,
    description: elsewhere.description,
    kind: 'action',
    actionLabel: `Open ${elsewhere.view}`,
    onInvoke: () => open(elsewhere.href),
  };
}
