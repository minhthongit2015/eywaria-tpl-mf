import type { AppHome } from '@eywaria-libs/app-platform/home';
import {
  connectNodeControlEndpoint,
  type ControlEndpointConnection,
} from '@eywaria/control-endpoint/node';
import type { EywariaTplMfControl } from '@eywaria-tpl-mf/core';
import { connectToDaemon } from './connectToDaemon';
import { startDetachedDaemon } from './startDetachedDaemon';

/**
 * The running daemon's control, starting the daemon first when none is running - for the commands
 * that need one. `onStarting` lets the command say so, on stderr, before the wait.
 */
export async function ensureDaemon(
  home: AppHome,
  onStarting: () => void = () => undefined,
): Promise<ControlEndpointConnection<EywariaTplMfControl>> {
  const running = await connectToDaemon(home);
  if (running) return running;
  onStarting();
  const record = await startDetachedDaemon(home);
  return connectNodeControlEndpoint<EywariaTplMfControl>({ url: record.url, token: record.token });
}
