import { afterEach, describe, expect, it, vi } from 'vitest';
import { claimDaemon } from '@eywaria-libs/app-platform/daemon';
import { createTestTerminal } from '@eywaria-libs/cli-kit/testing';
import { startControlEndpointHost } from '@eywaria/control-endpoint/node';
import { createEywariaTplMfCli } from '@eywaria-tpl-mf/cli';
import type { EywariaTplMfControl } from '@eywaria-tpl-mf/core';
import { appHome } from '@eywaria-tpl-mf/runtime';
import { freePort, isolateAppHome, serveControl } from '../../support';

// macOS reports no folder event when an aged hard link is removed, and the daemon's record is one:
// a `stop` that waits for that event waits for ever. Here no platform delivers it.
vi.mock('node:fs', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:fs')>()),
  watch: () => ({ close: () => undefined }),
}));

isolateAppHome('cli-stop');

const served: { close(): Promise<void> }[] = [];
afterEach(async () => {
  vi.useRealTimers();
  for (const each of served.splice(0)) await each.close().catch(() => undefined);
});

const cliOver = () => {
  const terminal = createTestTerminal({ tty: false });
  return { terminal, cli: createEywariaTplMfCli({ terminal: terminal.options }) };
};

describe('stop', () => {
  it('reports stopped when the daemon released its record and closed its endpoint', async () => {
    let daemon: { close(): Promise<void> } | undefined;
    daemon = await serveControl({
      stop: async () => {
        setTimeout(() => void daemon?.close(), 5);
      },
    } as Partial<EywariaTplMfControl>);
    served.push(daemon);
    const { cli, terminal } = cliOver();

    expect(await cli.run(['stop', '--json'])).toBe(0);

    expect(JSON.parse(terminal.stdout.plain)).toEqual({ running: false, stopped: true });
  }, 3_000);

  it('does not report stopped when the connection dropped and the daemon still runs', async () => {
    const host = await startControlEndpointHost({
      target: {
        stop: async () => {
          setTimeout(() => void host.close(), 5);
        },
      } as unknown as EywariaTplMfControl,
      token: 'test-token',
      port: await freePort(),
      cookieName: 'test-session',
    });
    const claim = claimDaemon(appHome(), {
      pid: process.pid,
      url: host.url,
      token: 'test-token',
      startedAt: new Date(0).toISOString(),
    });
    served.push({ close: async () => claim.release() });
    const { cli, terminal } = cliOver();

    expect(await cli.run(['stop', '--json'])).not.toBe(0);

    expect(terminal.stdout.plain).toContain('did not stop');
  }, 3_000);

  it('gives up after its timeout when the daemon never closes', async () => {
    let stopReached: () => void = () => undefined;
    const reached = new Promise<void>((resolve) => {
      stopReached = resolve;
    });
    served.push(
      await serveControl({
        stop: async () => stopReached(),
      } as Partial<EywariaTplMfControl>),
    );
    const { cli, terminal } = cliOver();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });

    const exit = cli.run(['stop', '--json']);
    await reached;
    await vi.advanceTimersByTimeAsync(15_000);

    expect(await exit).not.toBe(0);
    expect(terminal.stdout.plain).toContain('did not stop');
  }, 5_000);
});
