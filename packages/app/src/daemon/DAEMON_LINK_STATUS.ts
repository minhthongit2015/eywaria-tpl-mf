/** Where the page's line to the daemon stands. */
export const DAEMON_LINK_STATUS = Object.freeze({
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  /** The daemon stopped, or the line dropped; a person can connect again. */
  CLOSED: 'closed',
  /** The line could not open; `error` says why. */
  FAILED: 'failed',
} as const);

export type DaemonLinkStatus = (typeof DAEMON_LINK_STATUS)[keyof typeof DAEMON_LINK_STATUS];
