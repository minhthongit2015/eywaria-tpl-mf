import type { AppHome } from '@eywaria-libs/app-platform/home';
import { openSettings, standardSettingsLayers } from '@eywaria-libs/app-platform/settings';
import { EYWARIA_TPL_MF_SETTINGS } from './EYWARIA_TPL_MF_SETTINGS';
import type { EywariaTplMfSettings } from './EywariaTplMfSettings';
import type { OpenEywariaTplMfSettingsOptions } from './OpenEywariaTplMfSettingsOptions';

/** Opens the daemon's settings over app-platform's standard layers. */
export function openEywariaTplMfSettings(
  home: AppHome,
  options: OpenEywariaTplMfSettingsOptions = {},
): EywariaTplMfSettings {
  return openSettings(
    EYWARIA_TPL_MF_SETTINGS,
    standardSettingsLayers({
      home,
      ...(options.workspaceRoot === undefined ? {} : { workspaceRoot: options.workspaceRoot }),
      ...(options.flags === undefined ? {} : { flags: options.flags }),
      ...(options.env === undefined ? {} : { env: options.env }),
    }),
  );
}
