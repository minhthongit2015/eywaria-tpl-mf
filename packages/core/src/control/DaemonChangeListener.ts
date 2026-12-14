import type { DaemonState } from '../state/DaemonState';

/** Told the daemon's state after every change. */
export type DaemonChangeListener = (state: DaemonState) => void;
