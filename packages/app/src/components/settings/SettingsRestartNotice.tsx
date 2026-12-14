import { Alert } from '@eywaria-libs/ui-library';
import { Show, type JSX } from 'solid-js';
import type { SettingView } from '@eywaria-tpl-mf/core';

/**
 * The one notice the family's `SettingBase.requiresRestart` describes, beside Save: a start-only
 * setting either waits for a restart once saved, or will once the pending change is saved.
 *
 * - **Saved, waiting** (`SettingView.waitsForRestart`, from the daemon): names each setting and says
 *   what ends the wait, in the CLI's own sentence (redesign.md § 2d `settings.restartWaiting`). It
 *   holds whoever saved the value (this page, the CLI or a hand edit), and goes when the daemon
 *   restarts or the value is put back.
 * - **Pending, not saved yet** (`pending`): the family's sentence (`SettingsCommitBar`).
 *
 * Without it a saved change to the port looked ignored: the row said "Takes effect after a
 * restart." before the save and nothing said after it that the old value was still in use.
 */
export function SettingsRestartNotice(props: {
  readonly settings: readonly SettingView[];
  readonly pending: boolean;
}): JSX.Element {
  const waiting = () =>
    props.settings.filter((setting) => setting.waitsForRestart === true).map(({ path }) => path);
  const names = () => {
    const paths = waiting();
    return paths.length < 2
      ? paths.join('')
      : `${paths.slice(0, -1).join(', ')} and ${paths.at(-1) ?? ''}`;
  };
  return (
    <Show
      when={waiting().length > 0}
      fallback={
        <Show when={props.pending}>
          <Alert severity="info">Some pending changes take effect after the next restart.</Alert>
        </Show>
      }
    >
      <Alert severity="info">
        The daemon reads {names()} only when it starts: restart it to use the new{' '}
        {waiting().length > 1 ? 'values' : 'value'}.
      </Alert>
    </Show>
  );
}
