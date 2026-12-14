import {
  describeSettingsPlace,
  type SettingsLayerView,
  type SettingView,
} from '@eywaria-tpl-mf/core';
import { describeSettingValue } from './describeSettingValue';
import { describeRestartWait } from './describeRestartWait';
import { sentenceStart } from './sentenceStart';

/**
 * What `settings unset` did, as the lines a person reads: what was removed and from which file -
 * or that the file said nothing there - and what the key resolves to now, and, when the running
 * daemon reads the key only at start, that the change waits for its restart.
 */
export function describeSettingUnset(change: {
  readonly path: string;
  readonly layer: SettingsLayerView;
  readonly removed: boolean;
  readonly now: SettingView;
  /** Whether what reads a start-only key may be running, and keeps its old value until it restarts. */
  readonly running: boolean;
}): readonly string[] {
  const place = describeSettingsPlace({ layer: change.layer.id, source: change.layer.source });
  return change.removed
    ? [
        `Removed ${change.path} from ${place}.`,
        `${change.path} is now ${describeSettingValue(change.now)}.`,
        ...describeRestartWait(change),
      ]
    : [
        `${sentenceStart(place)} had nothing at ${change.path}, so nothing changed.`,
        `${change.path} is ${describeSettingValue(change.now)}.`,
      ];
}
