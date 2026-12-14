import type { DaemonState } from '@eywaria-tpl-mf/core';

/** How many of the latest activity entries the live view shows. */
const ACTIVITY_LINES = 8;

/**
 * The daemon's state as the lines of one terminal frame: the plain `status` output and every
 * redraw of `start --view terminal` and `status --watch`. Pure, so a test reads it without a
 * terminal; `LiveScreen` fits it to the window.
 */
export function renderStatusFrame(state: DaemonState, appName: string): string[] {
  const lines = [
    `${appName} ${state.version} - pid ${state.pid}, since ${state.startedAt}`,
    `  web face   ${state.webUrl}`,
    `  control    ${state.controlUrl}`,
    `  eywaria    ${state.eywaria.status} as ${state.eywaria.eywarianId}${state.eywaria.detail ? ` - ${state.eywaria.detail}` : ''}`,
    '',
    'Toolchains',
    ...state.toolchains.map((toolchain) => {
      const where = toolchain.version
        ? ` ${toolchain.version}${toolchain.source ? ` (${toolchain.source})` : ''}`
        : '';
      const step = toolchain.progress ? ` - ${toolchain.progress.message}` : '';
      return `  ${toolchain.displayName.padEnd(12)} ${toolchain.status}${where}${step}`;
    }),
    '',
    'Activity',
    ...(state.activity.length === 0
      ? ['  nothing yet']
      : state.activity
          .slice(-ACTIVITY_LINES)
          .map(
            (entry) =>
              `  ${entry.at.slice(11, 19)} ${entry.level.padEnd(5)} ${entry.source.padEnd(10)} ${entry.message}`,
          )),
  ];
  return lines;
}
