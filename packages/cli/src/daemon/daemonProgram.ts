import type { ServiceProgram } from '@eywaria-libs/app-platform/service';

/**
 * The program that is the daemon: this same program, run again as `start --view none` with the
 * arguments this process was started with (`execArgv`), so what a face starts and what the
 * operating system's supervisor starts are one and the same.
 */
export function daemonProgram(startArgs: readonly string[] = []): ServiceProgram {
  const entry = process.argv[1];
  if (entry === undefined) throw new Error('cannot tell which script is running to start it again');
  return {
    executable: process.execPath,
    args: [...process.execArgv, entry, 'start', '--view', 'none', ...startArgs],
  };
}
