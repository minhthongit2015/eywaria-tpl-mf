import type { DaemonRecord } from '@eywaria-libs/app-platform/daemon';
import type { EywariaTplMfControl } from '@eywaria-tpl-mf/core';

/** A running daemon, as the process that started it holds it. */
export interface EywariaTplMf {
  /** What it announced in `~/.eywaria/<app-id>/daemon.json`. */
  readonly record: DaemonRecord;
  readonly control: EywariaTplMfControl;
  /** Its web face, with a one-time ticket: opens signed in, once. */
  browserLink(): string;
  /** Resolves when it has stopped, whoever asked - a face through `control.stop()`, or `stop()`. */
  readonly stopped: Promise<void>;
  stop(): Promise<void>;
}
