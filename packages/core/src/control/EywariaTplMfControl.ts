import type { SettingsReport } from '../settings/SettingsReport';
import type { SettingView } from '../settings/SettingView';
import type { DaemonState } from '../state/DaemonState';
import type { ToolchainState } from '../state/ToolchainState';
import type { DaemonChangeListener } from './DaemonChangeListener';
import type { EYWARIA_TPL_MF_EVENTS } from './EYWARIA_TPL_MF_EVENTS';

type ChangedEvent = typeof EYWARIA_TPL_MF_EVENTS.CHANGED;

/**
 * What every face of the app can ask of the running daemon - the one contract the CLI, the desktop
 * window and the browser view share. The daemon implements it; the control endpoint carries it to
 * each face over LiteRPC, where every method is a call to the daemon process.
 *
 * Every method is asynchronous, because for every caller but the daemon itself it is a network
 * call. Anything that happens over time is the `changed` event on this object, subscribed with
 * `on` - a face redraws when the daemon says something changed, and never asks on a timer.
 *
 * A new capability is a method here, its implementation in the runtime's control, a command in
 * the CLI and, where a person needs it, a page - the four places a face can reach it from.
 */
export interface EywariaTplMfControl {
  status(): Promise<DaemonState>;

  /** Every setting with the layer that decided it, and every layer. */
  explainSettings(): Promise<SettingsReport>;
  /** Writes `value` at `path` in `layer` (`user` or `workspace`); `null` stops the layers below. */
  setSetting(layer: string, path: string, value: unknown): Promise<SettingView>;
  /** Removes what `layer` says at `path`, so the layers below decide again. */
  unsetSetting(layer: string, path: string): Promise<SettingView>;

  listToolchains(): Promise<readonly ToolchainState[]>;
  /** Finds the toolchain, installing it into the app's home when the machine has nothing good enough. */
  ensureToolchain(id: string): Promise<ToolchainState>;

  /** A one-time address that opens the web face signed in (the ticket in it works once). */
  browserLink(): Promise<string>;
  /** Stops the daemon: its services stop, its record is released, its process exits. */
  stop(): Promise<void>;

  on(event: ChangedEvent, listener: DaemonChangeListener): void;
  off(event: ChangedEvent, listener: DaemonChangeListener): void;
}
