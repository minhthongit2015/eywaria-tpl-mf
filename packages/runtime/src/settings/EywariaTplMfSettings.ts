import type { Settings } from '@eywaria-libs/app-platform/settings';
import type { EYWARIA_TPL_MF_SETTINGS } from './EYWARIA_TPL_MF_SETTINGS';

/** The daemon's settings, opened over their layers. */
export type EywariaTplMfSettings = Settings<(typeof EYWARIA_TPL_MF_SETTINGS)['tree']>;
