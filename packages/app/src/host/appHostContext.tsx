import { createContext, useContext, type JSX } from 'solid-js';
import type { AppHost } from './AppHost';

const AppHostContext = createContext<AppHost>();

/** Supplies the running delivery's host to every page beneath it. */
export function AppHostProvider(props: { host: AppHost; children: JSX.Element }): JSX.Element {
  return <AppHostContext.Provider value={props.host}>{props.children}</AppHostContext.Provider>;
}

/** The running delivery's host. Refuses outside `AppHostProvider`: there is no daemon without one. */
export function useAppHost(): AppHost {
  const host = useContext(AppHostContext);
  if (!host) throw new Error('useAppHost is called outside AppHostProvider - mountApp supplies it');
  return host;
}
