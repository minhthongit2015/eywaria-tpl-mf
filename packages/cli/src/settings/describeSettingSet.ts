import {
  describeSettingsPlace,
  formatSettingValue,
  type SettingsLayerView,
  type SettingView,
} from '@eywaria-tpl-mf/core';
import { describeRestartWait } from './describeRestartWait';
import { sentenceStart } from './sentenceStart';

/**
 * What `settings set` did, as the lines a person reads: the value written and the file it went to,
 * and - when a layer above still decides the key - which one, and what the key still is; or, when
 * the running daemon reads the key only at start, that the new value waits for its restart.
 */
export function describeSettingSet(change: {
  readonly path: string;
  readonly layer: SettingsLayerView;
  readonly value: unknown;
  readonly now: SettingView;
  /** Whether what reads a start-only key may be running, and keeps its old value until it restarts. */
  readonly running: boolean;
}): readonly string[] {
  const place = describeSettingsPlace({ layer: change.layer.id, source: change.layer.source });
  const written = `Set ${change.path} to ${formatSettingValue(change.value)} in ${place}.`;
  if (change.now.decidedBy === change.layer.id) return [written, ...describeRestartWait(change)];
  const deciding = [...change.now.contributions]
    .reverse()
    .find((contribution) => contribution.layer === change.now.decidedBy);
  const still = change.now.value === undefined ? 'not set' : formatSettingValue(change.now.value);
  return [
    written,
    `${sentenceStart(deciding ? describeSettingsPlace(deciding) : 'a layer above it')} overrides it, so ${change.path} is still ${still}.`,
  ];
}
