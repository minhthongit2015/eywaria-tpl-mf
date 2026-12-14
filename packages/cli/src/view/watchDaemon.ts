import { LiveScreen } from '@eywaria-libs/cli-kit';
import type { DaemonState, EywariaTplMfControl } from '@eywaria-tpl-mf/core';
import { EYWARIA_TPL_MF_EVENTS, type DaemonChangeListener } from '@eywaria-tpl-mf/core';
import { renderStatusFrame } from './renderStatusFrame';

/**
 * Draws the daemon's state in place, once now and again on every `changed` it announces, until
 * `until` settles. Event-driven: nothing is redrawn while nothing changes. The last frame stays on
 * screen with the cursor under it.
 */
export async function watchDaemon(
  control: Pick<EywariaTplMfControl, 'status' | 'on' | 'off'>,
  stream: NodeJS.WriteStream,
  appName: string,
  until: Promise<unknown>,
): Promise<void> {
  const screen = new LiveScreen(stream);
  const draw = (state: DaemonState): void => screen.draw(renderStatusFrame(state, appName));
  const listener: DaemonChangeListener = (state) => draw(state);
  await control.on(EYWARIA_TPL_MF_EVENTS.CHANGED, listener);
  draw(await control.status());
  try {
    await until;
  } finally {
    await Promise.resolve(control.off(EYWARIA_TPL_MF_EVENTS.CHANGED, listener)).catch(
      () => undefined,
    );
    screen.finish();
  }
}
