import { createContext, onCleanup, useContext, type JSX } from 'solid-js';
import { useAppHost } from '../host/appHostContext';
import { createDaemonSession } from './createDaemonSession';
import type { DaemonSession } from './DaemonSession';

const DaemonSessionContext = createContext<DaemonSession>();

/**
 * Opens one line to the daemon for the whole app, so every page shares one state and one
 * subscription instead of each opening its own.
 */
export function DaemonSessionProvider(props: { children: JSX.Element }): JSX.Element {
  const session = createDaemonSession(useAppHost());
  onCleanup(() => session.dispose());
  return (
    <DaemonSessionContext.Provider value={session}>{props.children}</DaemonSessionContext.Provider>
  );
}

export function useDaemonSession(): DaemonSession {
  const session = useContext(DaemonSessionContext);
  if (!session) throw new Error('useDaemonSession is called outside DaemonSessionProvider');
  return session;
}
