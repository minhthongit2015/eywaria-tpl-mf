import { Match, Switch, type Accessor, type JSX } from 'solid-js';
import { ErrorState, LoadingState } from '@eywaria-libs/ui-library';
import type { DaemonState, EywariaTplMfControl } from '@eywaria-tpl-mf/core';
import { DAEMON_LINK_STATUS } from '../daemon/DAEMON_LINK_STATUS';
import { useDaemonSession } from '../daemon/daemonSessionContext';

/**
 * Renders its children with the daemon's state and control once the line is open, and in its place
 * the state of the line: connecting, closed (the daemon stopped), or failed with the reason and a
 * way to try again. Every page that shows the daemon goes through it, so none draws a half state.
 *
 * The state is handed over as an accessor, read where it is drawn: the page is built once, and each
 * `changed` the daemon announces moves exactly the parts that read what changed.
 */
export function DaemonGate(props: {
  children: (state: Accessor<DaemonState>, control: EywariaTplMfControl) => JSX.Element;
}): JSX.Element {
  const session = useDaemonSession();
  const state = (): DaemonState => session.state() as DaemonState;
  return (
    <Switch>
      <Match when={session.link() === DAEMON_LINK_STATUS.CONNECTING}>
        <LoadingState label="Reaching the daemon" />
      </Match>
      <Match when={session.link() === DAEMON_LINK_STATUS.FAILED}>
        <ErrorState
          message={session.error() ?? 'The daemon did not answer.'}
          onRetry={() => session.reconnect()}
        />
      </Match>
      <Match when={session.link() === DAEMON_LINK_STATUS.CLOSED}>
        <ErrorState
          message={
            session.reconnectsOnReturn
              ? 'The daemon has stopped. Start it again; this page reconnects when you come back to it, or with Retry.'
              : 'The daemon has stopped. Start it again, then reconnect.'
          }
          onRetry={() => session.reconnect()}
        />
      </Match>
      <Match when={session.state() !== undefined && session.control()}>
        {(control) => props.children(state, control())}
      </Match>
    </Switch>
  );
}
