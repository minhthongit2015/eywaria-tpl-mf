import type { DaemonConnection } from './DaemonConnection';
import type { DeliveryKind } from './DeliveryKind';

/**
 * Everything the pages need from whichever delivery is showing them - the whole seam between the
 * product surface and its shell.
 *
 * The pages never open a socket or read a file: the delivery knows how it reaches the daemon (the
 * desktop shell reads the daemon's record and hands over its token; the browser redeems the
 * one-time ticket it was opened with for a session cookie) and returns the same connection.
 */
export interface AppHost {
  readonly delivery: DeliveryKind;
  /**
   * Whether `connect` starts the daemon when none answers (the desktop shell does; a browser cannot).
   * A delivery that cannot start one may reconnect on its own when the page is looked at again,
   * since doing so never brings back a daemon that was stopped on purpose.
   */
  readonly connectStartsDaemon: boolean;
  /** Opens a line to the running daemon; rejects with a sentence a person can act on. */
  connect(): Promise<DaemonConnection>;
  /** Shows the window once the first route has painted. A browser has nothing to reveal. */
  revealWindow(): Promise<void>;
}
