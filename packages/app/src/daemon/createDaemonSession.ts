import { createSignal } from 'solid-js';
import {
  EYWARIA_TPL_MF_EVENTS,
  type DaemonChangeListener,
  type DaemonState,
  type EywariaTplMfControl,
} from '@eywaria-tpl-mf/core';
import type { AppHost } from '../host/AppHost';
import type { DaemonConnection } from '../host/DaemonConnection';
import { DAEMON_LINK_STATUS, type DaemonLinkStatus } from './DAEMON_LINK_STATUS';
import type { DaemonSession } from './DaemonSession';

/**
 * Opens the line to the daemon and keeps its state in a signal: one `status()` read on connect,
 * then every `changed` the daemon announces. No page asks the daemon for its state again - each
 * draws from this one signal, which moves only when the daemon says something changed.
 *
 * When the line closes the session says so and waits: reconnecting is the person's choice
 * (`reconnect`), because a daemon that was stopped on purpose should not be restarted by a page
 * left open. A delivery whose `connect` cannot start a daemon (the browser) also tries once each
 * time the page is looked at again - shown, or focused - which is an event of the person's, not a
 * timer: after a daemon restart the page is back the moment someone returns to it.
 */
export function createDaemonSession(host: AppHost): DaemonSession {
  const [link, setLink] = createSignal<DaemonLinkStatus>(DAEMON_LINK_STATUS.CONNECTING);
  const [error, setError] = createSignal<string>();
  const [state, setState] = createSignal<DaemonState>();
  const [control, setControl] = createSignal<EywariaTplMfControl>();
  let connection: DaemonConnection | undefined;
  let disposed = false;

  const listener: DaemonChangeListener = (next) => {
    setState(next);
  };

  const open = async (): Promise<void> => {
    setLink(DAEMON_LINK_STATUS.CONNECTING);
    setError(undefined);
    try {
      const opened = await host.connect();
      if (disposed) {
        opened.close();
        return;
      }
      connection = opened;
      opened.onClosed(() => {
        if (connection !== opened) return;
        connection = undefined;
        setControl(undefined);
        setLink(DAEMON_LINK_STATUS.CLOSED);
      });
      await opened.control.on(EYWARIA_TPL_MF_EVENTS.CHANGED, listener);
      setState(await opened.control.status());
      setControl(() => opened.control);
      setLink(DAEMON_LINK_STATUS.CONNECTED);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setLink(DAEMON_LINK_STATUS.FAILED);
    }
  };

  void open();

  const reconnect = (): void => {
    if (link() === DAEMON_LINK_STATUS.CONNECTING || link() === DAEMON_LINK_STATUS.CONNECTED) return;
    void open();
  };
  const onReturn = (): void => {
    if (document.visibilityState === 'visible') reconnect();
  };
  const watchesReturn = !host.connectStartsDaemon && typeof window !== 'undefined';
  if (watchesReturn) {
    window.addEventListener('focus', onReturn);
    document.addEventListener('visibilitychange', onReturn);
  }

  return {
    link,
    error,
    state,
    control,
    reconnectsOnReturn: watchesReturn,
    reconnect,
    dispose() {
      disposed = true;
      if (watchesReturn) {
        window.removeEventListener('focus', onReturn);
        document.removeEventListener('visibilitychange', onReturn);
      }
      connection?.close();
      connection = undefined;
    },
  };
}
