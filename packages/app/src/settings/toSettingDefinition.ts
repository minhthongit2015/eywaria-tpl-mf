import type { SettingDefinition } from '@eywaria-libs/ui-prebuilt/patterns';
import type { SettingView } from '@eywaria-tpl-mf/core';

/**
 * A daemon setting as the settings row draws it, or `undefined` for a kind a row cannot edit
 * (a list, a record, raw JSON) - those are shown and edited in the file their layer names.
 * The row's default is what the declaration says, so "modified" marks a value some layer set.
 */
export function toSettingDefinition(setting: SettingView): SettingDefinition | undefined {
  const declared = setting.contributions.find((each) => each.layer === 'defaults')?.value;
  const base = {
    id: setting.path,
    label: setting.path,
    description: setting.description,
    // The row says "Takes effect after a restart." beside the value (ui-prebuilt SettingRow).
    ...(setting.requiresRestart === true ? { requiresRestart: true } : {}),
  };
  switch (setting.kind) {
    case 'boolean':
      return { ...base, kind: 'toggle', default: declared === true };
    case 'number':
      return { ...base, kind: 'number', default: typeof declared === 'number' ? declared : 0 };
    case 'choice':
      return {
        ...base,
        kind: 'select',
        default: typeof declared === 'string' ? declared : '',
        options: (setting.choices ?? []).map((choice) => ({ value: choice, label: choice })),
      };
    case 'string':
      return setting.secret
        ? undefined
        : { ...base, kind: 'text', default: typeof declared === 'string' ? declared : '' };
    default:
      return undefined;
  }
}
