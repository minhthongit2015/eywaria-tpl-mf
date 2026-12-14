import type { ActivityEntry } from '../activity/ActivityEntry';
import type { DaemonChangeListener } from '../control/DaemonChangeListener';
import type { DaemonState } from '../state/DaemonState';
import type { EywariaConnectionState } from '../state/EywariaConnectionState';
import type { ToolchainState } from '../state/ToolchainState';

/**
 * The daemon's state, owned in one place: every service writes its part here, and every change is
 * announced once, as the whole new state, to whoever listens - the control endpoint's clients.
 */
export interface DaemonStateStore {
  snapshot(): DaemonState;
  setEywaria(state: EywariaConnectionState): void;
  /** Adds the toolchain, or replaces the one with its id. */
  setToolchain(state: ToolchainState): void;
  record(entry: Omit<ActivityEntry, 'id' | 'at'>): void;
  markSettingsChanged(): void;
  subscribe(listener: DaemonChangeListener): () => void;
}
