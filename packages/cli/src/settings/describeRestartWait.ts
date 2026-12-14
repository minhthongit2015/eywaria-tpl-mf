import type { SettingView } from '@eywaria-tpl-mf/core';

/**
 * The line a write adds when the running daemon reads the key only when it starts
 * (`requiresRestart`): the new value is saved, and the daemon goes on with the old one until it
 * restarts. Nothing when no daemon runs - the one that starts next reads the files - or when the
 * key is read live. It names no command: a daemon run as a service restarts with `service restart`,
 * one started by hand with `stop` and `start`, and the person knows which theirs is.
 */
export function describeRestartWait(change: {
  readonly path: string;
  readonly now: SettingView;
  readonly running: boolean;
}): readonly string[] {
  if (change.now.requiresRestart !== true || !change.running) return [];
  return [`The daemon reads ${change.path} only when it starts: restart it to use the new value.`];
}
