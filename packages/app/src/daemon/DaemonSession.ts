import type { Accessor } from 'solid-js';
import type { DaemonState, EywariaTplMfControl } from '@eywaria-tpl-mf/core';
import type { DaemonLinkStatus } from './DAEMON_LINK_STATUS';

/** The page's view of the daemon: its state, kept current by the daemon's own `changed` events. */
export interface DaemonSession {
  readonly link: Accessor<DaemonLinkStatus>;
  readonly error: Accessor<string | undefined>;
  /** The daemon's latest state; `undefined` until the first one arrives. */
  readonly state: Accessor<DaemonState | undefined>;
  /** The daemon's control while the line is open. */
  readonly control: Accessor<EywariaTplMfControl | undefined>;
  /** Whether the line is opened again by itself when the page is shown or focused (`AppHost.connectStartsDaemon` false). */
  readonly reconnectsOnReturn: boolean;
  /** Opens the line again after it closed or failed. */
  reconnect(): void;
  dispose(): void;
}
