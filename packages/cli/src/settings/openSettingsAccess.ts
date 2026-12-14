import { describeSetting, openEywariaTplMfSettings, reportSettings } from '@eywaria-tpl-mf/runtime';
import type { CliServices } from '../CliServices';
import { connectToDaemon } from '../daemon/connectToDaemon';
import type { SettingsAccess } from './SettingsAccess';

/**
 * Through the running daemon when there is one - so the change is announced to every face at once -
 * and from the files directly when there is none. Setting a value never starts a daemon: the files
 * are the same either way, and a daemon that starts later reads them.
 */
export async function openSettingsAccess(services: CliServices): Promise<SettingsAccess> {
  const connection = await connectToDaemon(services.home);
  if (connection) {
    const control = connection.remote;
    return {
      running: true,
      explain: () => control.explainSettings(),
      set: (layer, path, value) => control.setSetting(layer, path, value),
      unset: (layer, path) => control.unsetSetting(layer, path),
      close: () => connection.close(),
    };
  }
  const settings = openEywariaTplMfSettings(services.home, {
    workspaceRoot: services.workspaceRoot,
  });
  return {
    running: false,
    explain: async () => reportSettings(settings),
    set: async (layer, path, value) =>
      describeSetting(settings.set(layer, path, value).explain(path)),
    unset: async (layer, path) => describeSetting(settings.unset(layer, path).explain(path)),
    close: () => undefined,
  };
}
