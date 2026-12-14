/** Where the daemon's connection to Eywaria stands. */
export const EYWARIA_CONNECTION_STATUS = Object.freeze({
  /** The `eywaria.connect` setting is off: the daemon runs on its own. */
  DISABLED: 'disabled',
  /** Dialling, signing in or registering - including waiting out a server that is not up yet. */
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  /** Refused for good (a key the server refused); the detail says why. */
  FAILED: 'failed',
} as const);

export type EywariaConnectionStatus =
  (typeof EYWARIA_CONNECTION_STATUS)[keyof typeof EYWARIA_CONNECTION_STATUS];
