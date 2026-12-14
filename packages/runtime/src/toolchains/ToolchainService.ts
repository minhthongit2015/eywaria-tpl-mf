import type { ToolchainState } from '@eywaria-tpl-mf/core';

/** The toolchains the daemon needs: where each stands, and installing the one that is missing. */
export interface ToolchainService {
  /** Looks every declared toolchain up on the machine, installing nothing. */
  survey(): Promise<void>;
  list(): readonly ToolchainState[];
  ensure(id: string): Promise<ToolchainState>;
}
