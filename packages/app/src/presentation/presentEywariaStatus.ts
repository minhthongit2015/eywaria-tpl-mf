import { EYWARIA_CONNECTION_STATUS, type EywariaConnectionStatus } from '@eywaria-tpl-mf/core';
import type { StatusPresentation } from './StatusPresentation';

const PRESENTATION: Readonly<Record<EywariaConnectionStatus, StatusPresentation>> = {
  [EYWARIA_CONNECTION_STATUS.CONNECTED]: { tone: 'success', label: 'Connected' },
  [EYWARIA_CONNECTION_STATUS.CONNECTING]: { tone: 'warning', label: 'Connecting' },
  [EYWARIA_CONNECTION_STATUS.DISABLED]: { tone: 'neutral', label: 'Not connecting' },
  [EYWARIA_CONNECTION_STATUS.FAILED]: { tone: 'error', label: 'Refused' },
};

/** The daemon's connection to Eywaria, as a mark. */
export function presentEywariaStatus(status: EywariaConnectionStatus): StatusPresentation {
  return PRESENTATION[status];
}
