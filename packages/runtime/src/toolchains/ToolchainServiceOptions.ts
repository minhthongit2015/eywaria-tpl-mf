import type { ToolchainProvisioner, ToolchainSpec } from '@eywaria-libs/app-platform/toolchain';
import type { DaemonStateStore } from '@eywaria-tpl-mf/core';

/** What the toolchain service is built from. */
export interface ToolchainServiceOptions {
  readonly store: DaemonStateStore;
  readonly specs: readonly ToolchainSpec[];
  /** Where installs go: `home.ensure('toolchains')`. */
  readonly root: string;
  readonly preferSystem: boolean;
  /** Replaces the provisioner app-platform builds - a test's, which downloads nothing. */
  readonly provisioner?: ToolchainProvisioner;
}
