import { TOOLCHAIN_STATUS, type ToolchainStatus } from '@eywaria-tpl-mf/core';
import type { StatusPresentation } from './StatusPresentation';

const PRESENTATION: Readonly<Record<ToolchainStatus, StatusPresentation>> = {
  [TOOLCHAIN_STATUS.READY]: { tone: 'success', label: 'Ready' },
  [TOOLCHAIN_STATUS.WORKING]: { tone: 'warning', label: 'Installing' },
  [TOOLCHAIN_STATUS.MISSING]: { tone: 'neutral', label: 'Not installed' },
  [TOOLCHAIN_STATUS.FAILED]: { tone: 'error', label: 'Failed' },
  [TOOLCHAIN_STATUS.UNKNOWN]: { tone: 'neutral', label: 'Not looked for' },
};

/** One toolchain's standing, as a mark. */
export function presentToolchainStatus(status: ToolchainStatus): StatusPresentation {
  return PRESENTATION[status];
}
