import { spawn } from 'node:child_process';
import { closeSync, openSync } from 'node:fs';
import type { DaemonRecord } from '@eywaria-libs/app-platform/daemon';
import type { AppHome } from '@eywaria-libs/app-platform/home';
import { daemonProgram } from './daemonProgram';
import { waitForRecord } from './waitForRecord';

const ANNOUNCE_TIMEOUT_MS = 20_000;

/**
 * Starts the daemon as a process of its own, outliving this one, and resolves with its record once
 * it has announced itself. It is this same program, run as `start --view none`, so the daemon a
 * face starts is the one `start` runs in a terminal; its output goes to `~/.eywaria/<app>/logs/daemon.log`.
 */
export async function startDetachedDaemon(
  home: AppHome,
  startArgs: readonly string[] = [],
): Promise<DaemonRecord> {
  const log = openSync(home.ensure('logs') + '/daemon.log', 'a');
  try {
    const program = daemonProgram(startArgs);
    const child = spawn(program.executable, [...program.args], {
      detached: true,
      stdio: ['ignore', log, log],
      windowsHide: true,
    });
    child.unref();
  } finally {
    closeSync(log);
  }
  const record = await waitForRecord(home, true, ANNOUNCE_TIMEOUT_MS);
  if (!record) throw new Error('The daemon stopped as soon as it started.');
  return record;
}
