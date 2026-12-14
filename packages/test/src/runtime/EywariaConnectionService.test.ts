import { createServer } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EYWARIA_CONNECTION_STATUS } from '@eywaria-tpl-mf/core';
import { EywariaConnectionService, startEywariaTplMf } from '@eywaria-tpl-mf/runtime';
import { fakeProvisioner, freePort, isolateAppHome } from '../support';

isolateAppHome('runtime-eywaria-connection');

/**
 * A daemon stopped while its connection still waits for an Eywaria server that is not up must not
 * stay alive: before the service aborted it on stop, the process outlived the stop by the
 * connection's whole retry budget (about 105 s).
 *
 * Its stop never awaited the dial, so how fast `stop` returns says nothing about the process: what
 * kept it alive was the connection dialling on after it. So the test counts the dials. Against the
 * real client dialling a loopback listener that drops every connection it accepts - each one a
 * refused dial the client retries - so the connection is really in a retry wait when the daemon
 * stops. The bound is 2 s against the policy's 105.
 */
const BOUND_MS = 2_000;

/** Longer than the policy's second wait (1 s): a connection still retrying dials within it. */
const QUIET_MS = 1_500;

/** A loopback listener that drops and counts every connection: each one is a refused dial. */
async function refusingServer(): Promise<{
  readonly url: string;
  dials(): number;
  close(): Promise<void>;
}> {
  let dials = 0;
  const server = createServer((socket) => {
    dials += 1;
    socket.destroy();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('no port');
  return {
    url: `ws://127.0.0.1:${address.port}/ws`,
    dials: () => dials,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

describe('EywariaConnectionService', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('stops at once while its first connection is still waiting for the server', async () => {
    const server = await refusingServer();
    vi.stubEnv('EYWARIA_SERVER_WEB_SOCKET_URL', server.url);
    const daemon = await startEywariaTplMf({
      flags: { control: { port: await freePort() }, eywaria: { connect: true } },
      toolchainProvisioner: fakeProvisioner(),
      services: [new EywariaConnectionService()],
    });

    // A refused dial: the connection says it will try again, and is now waiting to.
    await vi.waitFor(
      async () => {
        const { eywaria } = await daemon.control.status();
        expect(eywaria.status).toBe(EYWARIA_CONNECTION_STATUS.CONNECTING);
        expect(eywaria.detail).toMatch(/retrying/);
      },
      { timeout: 5_000 },
    );
    const stopping = Date.now();
    await daemon.stop();
    const stopped = Date.now() - stopping;
    const dialled = server.dials();
    await new Promise((resolve) => setTimeout(resolve, QUIET_MS));
    await server.close();

    expect(stopped).toBeLessThan(BOUND_MS);
    expect(dialled).toBeGreaterThan(0);
    // Nothing dials after the stop: the retry the connection was waiting on ended with it.
    expect(server.dials()).toBe(dialled);
  });
});
