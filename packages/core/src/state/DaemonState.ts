import type { ActivityEntry } from '../activity/ActivityEntry';
import type { DaemonIdentity } from './DaemonIdentity';
import type { EywariaConnectionState } from './EywariaConnectionState';
import type { ToolchainState } from './ToolchainState';

/**
 * Everything a face shows about the daemon, at one moment. Records only: it crosses the control
 * socket as data, and every face draws from it rather than asking the daemon piece by piece.
 */
export interface DaemonState extends DaemonIdentity {
  readonly eywaria: EywariaConnectionState;
  readonly toolchains: readonly ToolchainState[];
  /** The most recent things the daemon did, oldest first, bounded. */
  readonly activity: readonly ActivityEntry[];
  /**
   * Counts setting changes. A face that lists settings reads them again when this moves - the
   * values themselves are not in the state, because each one carries its layers.
   */
  readonly settingsRevision: number;
  /** Counts every change; a face can tell a stale snapshot from a fresh one. */
  readonly revision: number;
}
