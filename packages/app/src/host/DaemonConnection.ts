import type { EywariaTplMfControl } from '@eywaria-tpl-mf/core';

/** An open line to the daemon. */
export interface DaemonConnection {
  readonly control: EywariaTplMfControl;
  /** Called once, when the line closes - the daemon stopped, or `close()`. */
  onClosed(listener: () => void): () => void;
  close(): void;
}
