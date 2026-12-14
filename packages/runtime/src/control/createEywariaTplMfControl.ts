import {
  EYWARIA_TPL_MF_ERROR_CODE,
  EYWARIA_TPL_MF_EVENTS,
  EywariaTplMfFailure,
  type DaemonChangeListener,
  type EywariaTplMfControl,
} from '@eywaria-tpl-mf/core';
import { describeSetting } from '../settings/describeSetting';
import { refusedAsSetting } from '../settings/refusedAsSetting';
import { reportSettings } from '../settings/reportSettings';
import { startOnlyValuesOf } from '../settings/startOnlyValuesOf';
import type { EywariaTplMfControlParts } from './EywariaTplMfControlParts';

/**
 * The daemon's control: the object the control endpoint attaches every face to.
 *
 * A plain object of functions rather than a class instance, so every method is an own property -
 * what LiteRPC resolves a call against. Each method is a thin translation onto the part that owns
 * the answer; none holds state of its own. Every refusal a method can give is a
 * `EywariaTplMfFailure` - thrown by the part, or translated here (`refusedAsSetting`) - because a
 * plain `Error` reaches a face only as "RPC request failed".
 */
export function createEywariaTplMfControl(parts: EywariaTplMfControlParts): EywariaTplMfControl {
  const subscriptions = new Map<DaemonChangeListener, () => void>();
  // Made when the daemon starts, from the settings it started with: what it reads only at start is
  // in use until it restarts, so a face can say which saved values are still waiting for that.
  const startedWith = startOnlyValuesOf(parts.settings.current());
  const refuseEvent = (event: string): void => {
    if (event !== EYWARIA_TPL_MF_EVENTS.CHANGED) {
      throw new EywariaTplMfFailure(
        EYWARIA_TPL_MF_ERROR_CODE.EVENT_UNKNOWN,
        `the daemon announces "${EYWARIA_TPL_MF_EVENTS.CHANGED}" only, not "${event}"`,
      );
    }
  };
  return {
    status: async () => parts.store.snapshot(),

    explainSettings: async () => reportSettings(parts.settings, startedWith),
    setSetting: async (layer, path, value) =>
      describeSetting(
        refusedAsSetting(() => parts.settings.set(layer, path, value)).explain(path),
        startedWith,
      ),
    unsetSetting: async (layer, path) =>
      describeSetting(
        refusedAsSetting(() => parts.settings.unset(layer, path)).explain(path),
        startedWith,
      ),

    listToolchains: async () => parts.toolchains.list(),
    ensureToolchain: (id) => parts.toolchains.ensure(id),

    browserLink: async () => parts.browserLink(),
    stop: async () => {
      // After this answer has left: stopping first would close the socket it travels on.
      setImmediate(() => void parts.stop());
    },

    on(event, listener) {
      refuseEvent(event);
      if (subscriptions.has(listener)) return;
      subscriptions.set(listener, parts.store.subscribe(listener));
    },
    off(event, listener) {
      refuseEvent(event);
      subscriptions.get(listener)?.();
      subscriptions.delete(listener);
    },
  };
}
