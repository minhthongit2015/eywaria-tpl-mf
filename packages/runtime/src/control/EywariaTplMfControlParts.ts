import type { DaemonStateStore } from '@eywaria-tpl-mf/core';
import type { EywariaTplMfSettings } from '../settings/EywariaTplMfSettings';
import type { ToolchainService } from '../toolchains/ToolchainService';

/** What the daemon's control answers from. */
export interface EywariaTplMfControlParts {
  readonly store: DaemonStateStore;
  readonly settings: EywariaTplMfSettings;
  readonly toolchains: ToolchainService;
  readonly browserLink: () => string;
  /** Stops the daemon; called after the face that asked has had its answer. */
  readonly stop: () => Promise<void>;
}
