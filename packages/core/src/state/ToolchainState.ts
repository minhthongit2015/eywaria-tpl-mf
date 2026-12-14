import type { ToolchainProgress } from './ToolchainProgress';
import type { ToolchainStatus } from './TOOLCHAIN_STATUS';

/** One runtime or tool the daemon runs things with, and where it stands. */
export interface ToolchainState {
  readonly id: string;
  readonly displayName: string;
  readonly status: ToolchainStatus;
  readonly version?: string;
  readonly executable?: string;
  /** `system`: the machine's copy, good enough. `provisioned`: installed into the app's home. */
  readonly source?: 'system' | 'provisioned';
  /** The current step while `working`; the failure while `failed`. */
  readonly progress?: ToolchainProgress;
}
