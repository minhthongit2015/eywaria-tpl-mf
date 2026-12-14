import type { AppHome } from '@eywaria-libs/app-platform/home';
import type { DaemonStateStore, EywariaTplMfControl } from '@eywaria-tpl-mf/core';
import type { EywariaTplMfSettings } from '../settings/EywariaTplMfSettings';
import type { ToolchainService } from '../toolchains/ToolchainService';

/** What every service of the daemon is given: the state it writes to and what it may read. */
export interface DaemonServiceContext {
  readonly home: AppHome;
  readonly settings: EywariaTplMfSettings;
  readonly store: DaemonStateStore;
  readonly toolchains: ToolchainService;
  /** The daemon's own control - what the eywarian's api answers from. */
  readonly control: EywariaTplMfControl;
}
