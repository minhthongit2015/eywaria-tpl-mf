import { defineSettings, setting } from '@eywaria-libs/app-platform/settings';

/**
 * Everything the daemon can be told - the one place a setting is declared.
 *
 * Read through app-platform's standard layers, lowest first: these defaults, the person's
 * `~/.eywaria/<app-id>/config.json`, the workspace's `<root>/.eywaria/<app-id>.json`, the
 * environment (`<APP_ID>__CONTROL__PORT`), the command line. A new setting is one line here; the
 * CLI's `settings` commands and the Settings page list it with no further change.
 */
export const EYWARIA_TPL_MF_SETTINGS = defineSettings({
  control: {
    host: setting.string({
      description:
        'Where the control endpoint and the web face listen. Anything but loopback also needs --expose on start.',
      default: '127.0.0.1',
      // Bound once, when the app starts its control endpoint.
      requiresRestart: true,
    }),
    port: setting.number({
      description: 'The port of the control endpoint and of the web face it serves.',
      default: 4460,
      requiresRestart: true,
    }),
  },
  eywaria: {
    connect: setting.boolean({
      description: 'Connect to Eywaria as this app’s standalone eywarian.',
      default: true,
      // Read once, when the connection service starts.
      requiresRestart: true,
    }),
  },
  toolchains: {
    preferSystem: setting.boolean({
      description:
        'Use a good-enough copy already on this machine; off installs every toolchain into the app’s home.',
      default: true,
      // Handed to the toolchain service once, when the app starts.
      requiresRestart: true,
    }),
  },
});
