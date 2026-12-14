import { findDaemon } from '@eywaria-libs/app-platform/daemon';
import type { AppHome } from '@eywaria-libs/app-platform/home';
import type { ControlEndpointConnection } from '@eywaria/control-endpoint/node';

/**
 * Resolves when a daemon asked to stop has closed this connection and left no record.
 *
 * The daemon releases its record and then closes its endpoint, so the close is the signal and the
 * record is read once, at that moment. A folder watch cannot serve here: macOS reports no event
 * when an aged hard link is removed, and the record is one. A close with the record still standing
 * is a dropped connection to a daemon that is still running.
 */
export function waitForDaemonToClose<T extends object>(
  connection: ControlEndpointConnection<T>,
  home: AppHome,
  timeoutMs: number,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      stopWaiting();
      reject(new Error(`The daemon did not stop within ${timeoutMs / 1000} s.`));
    }, timeoutMs);
    const stopWaiting = connection.onClosed(() => {
      clearTimeout(timer);
      if (findDaemon(home)) {
        reject(
          new Error('The daemon did not stop: its connection closed and it is still running.'),
        );
      } else {
        resolve();
      }
    });
  });
}
