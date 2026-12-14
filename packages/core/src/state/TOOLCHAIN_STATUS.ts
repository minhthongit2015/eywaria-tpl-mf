/** Where one toolchain the daemon needs stands on this machine. */
export const TOOLCHAIN_STATUS = Object.freeze({
  /** Not looked for yet. */
  UNKNOWN: 'unknown',
  /** Being looked for, resolved, downloaded, verified or unpacked - `progress` says which. */
  WORKING: 'working',
  READY: 'ready',
  /** Not on the machine and not installed yet; `ensure` installs it. */
  MISSING: 'missing',
  FAILED: 'failed',
} as const);

export type ToolchainStatus = (typeof TOOLCHAIN_STATUS)[keyof typeof TOOLCHAIN_STATUS];
