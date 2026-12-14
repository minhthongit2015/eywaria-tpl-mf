import { findDaemon } from '@eywaria-libs/app-platform/daemon';
import type { AppHome } from '@eywaria-libs/app-platform/home';
import {
  connectNodeControlEndpoint,
  type ControlEndpointConnection,
} from '@eywaria/control-endpoint/node';
import type { EywariaTplMfControl } from '@eywaria-tpl-mf/core';

/** The running daemon's control, or `undefined` when no daemon is running. */
export async function connectToDaemon(
  home: AppHome,
): Promise<ControlEndpointConnection<EywariaTplMfControl> | undefined> {
  const record = findDaemon(home);
  if (!record) return undefined;
  return connectNodeControlEndpoint<EywariaTplMfControl>({ url: record.url, token: record.token });
}
