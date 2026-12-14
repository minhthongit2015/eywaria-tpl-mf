import { ACTIVITY_LEVEL, type ActivityLevel } from '@eywaria-tpl-mf/core';
import type { StatusPresentation } from './StatusPresentation';

const PRESENTATION: Readonly<Record<ActivityLevel, StatusPresentation>> = {
  [ACTIVITY_LEVEL.INFO]: { tone: 'info', label: 'Info' },
  [ACTIVITY_LEVEL.WARN]: { tone: 'warning', label: 'Warning' },
  [ACTIVITY_LEVEL.ERROR]: { tone: 'error', label: 'Error' },
};

/** One activity entry's weight, as a mark. */
export function presentActivityLevel(level: ActivityLevel): StatusPresentation {
  return PRESENTATION[level];
}
