import { connectControlEndpoint } from '@eywaria/control-endpoint';
import type { EywariaTplMfControl } from '@eywaria-tpl-mf/core';
import type { DaemonConnection } from './DaemonConnection';

/**
 * The line both deliveries open: the daemon's control socket, with the token where the delivery has
 * one (the desktop shell) and the session cookie where it does not (the browser).
 */
export async function connectDaemon(url: string, token?: string): Promise<DaemonConnection> {
  const connection = await connectControlEndpoint<EywariaTplMfControl>({
    url,
    ...(token === undefined ? {} : { token }),
  });
  return {
    control: connection.remote,
    onClosed: (listener) => connection.onClosed(listener),
    close: () => connection.close(),
  };
}
