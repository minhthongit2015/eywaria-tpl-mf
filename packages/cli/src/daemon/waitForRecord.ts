import { watch } from 'node:fs';
import { DAEMON_FILE, findDaemon, type DaemonRecord } from '@eywaria-libs/app-platform/daemon';
import type { AppHome } from '@eywaria-libs/app-platform/home';

/**
 * Resolves when a daemon's record appears (`present: true`) or disappears (`false`) in the home.
 *
 * Watches the folder rather than asking on a timer: the record is written by hard-linking it into
 * place and removed by unlinking it, both of which the folder reports. The timeout is the one
 * timer, and it ends the wait - it never repeats a read.
 */
export function waitForRecord(
  home: AppHome,
  present: boolean,
  timeoutMs: number,
): Promise<DaemonRecord | undefined> {
  return new Promise((resolve, reject) => {
    const settled = (): boolean => (findDaemon(home) !== undefined) === present;
    if (settled()) {
      resolve(findDaemon(home));
      return;
    }
    const watcher = watch(home.ensure(), (_event, name) => {
      if (name !== null && !name.toString().startsWith(DAEMON_FILE)) return;
      if (!settled()) return;
      finish();
      resolve(findDaemon(home));
    });
    const timer = setTimeout(() => {
      finish();
      reject(
        new Error(
          present
            ? `The daemon did not announce itself within ${timeoutMs / 1000} s. Its log is ${home.path('logs', 'daemon.log')}.`
            : `The daemon did not stop within ${timeoutMs / 1000} s.`,
        ),
      );
    }, timeoutMs);
    const finish = (): void => {
      clearTimeout(timer);
      watcher.close();
    };
  });
}
