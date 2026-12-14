import { claimDaemon } from '@eywaria-libs/app-platform/daemon';
import { startControlEndpointHost } from '@eywaria/control-endpoint/node';
import type { EywariaTplMfControl } from '@eywaria-tpl-mf/core';
import { appHome } from '@eywaria-tpl-mf/runtime';
import { freePort } from './freePort';

/**
 * Puts `control` where the CLI looks for the daemon: served on the real control endpoint, its record
 * claimed in this suite's home - so a command reaches it exactly as it reaches a daemon, over
 * LiteRPC with the token, and a refusal crosses the same error mapper. `close` releases both.
 */
export async function serveControl(
  control: Partial<EywariaTplMfControl>,
): Promise<{ close(): Promise<void> }> {
  const token = 'test-token';
  const host = await startControlEndpointHost({
    target: control as EywariaTplMfControl,
    token,
    port: await freePort(),
    cookieName: 'test-session',
  });
  const claim = claimDaemon(appHome(), {
    pid: process.pid,
    url: host.url,
    token,
    startedAt: new Date(0).toISOString(),
  });
  return {
    async close() {
      claim.release();
      await host.close();
    },
  };
}
