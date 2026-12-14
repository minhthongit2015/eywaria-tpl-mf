import { existsSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { DAEMON_FILE, DaemonAlreadyRunningError } from '@eywaria-libs/app-platform/daemon';
import { connectControlEndpoint } from '@eywaria/control-endpoint';
import {
  EYWARIA_CONNECTION_STATUS,
  TOOLCHAIN_STATUS,
  type DaemonState,
  type EywariaTplMfControl,
} from '@eywaria-tpl-mf/core';
import { appHome, startEywariaTplMf, type EywariaTplMf } from '@eywaria-tpl-mf/runtime';
import { fakeProvisioner, freePort, isolateAppHome } from '../support';

isolateAppHome('daemon-suite');

/**
 * The daemon end to end, the way every face reaches it: started in this process, then driven only
 * through its control endpoint with the token from its record - LiteRPC calls, and its `changed`
 * event carried back over the socket.
 */
const running: EywariaTplMf[] = [];

async function start(): Promise<EywariaTplMf> {
  const daemon = await startEywariaTplMf({
    flags: { control: { port: await freePort() }, eywaria: { connect: false } },
    toolchainProvisioner: fakeProvisioner(),
    services: [],
  });
  running.push(daemon);
  return daemon;
}

afterEach(async () => {
  for (const daemon of running.splice(0)) await daemon.stop();
});

describe('startEywariaTplMf', () => {
  it('announces itself in its record and answers a token holder', async () => {
    const daemon = await start();
    expect(existsSync(appHome().path(DAEMON_FILE))).toBe(true);
    const connection = await connectControlEndpoint<EywariaTplMfControl>({
      url: daemon.record.url,
      token: daemon.record.token,
    });
    const state = await connection.remote.status();
    expect(state.pid).toBe(process.pid);
    expect(state.controlUrl).toBe(daemon.record.url);
    expect(state.eywaria.status).toBe(EYWARIA_CONNECTION_STATUS.CONNECTING);
    connection.close();
  });

  it('carries a settings change to a subscribed face as an event', async () => {
    const daemon = await start();
    const connection = await connectControlEndpoint<EywariaTplMfControl>({
      url: daemon.record.url,
      token: daemon.record.token,
    });
    const changed = new Promise<DaemonState>((resolve) => {
      void connection.remote.on('changed', (state: DaemonState) => {
        if (state.settingsRevision > 0) resolve(state);
      });
    });
    const view = await connection.remote.setSetting('user', 'toolchains.preferSystem', false);
    expect(view).toMatchObject({
      path: 'toolchains.preferSystem',
      value: false,
      decidedBy: 'user',
    });
    expect((await changed).settingsRevision).toBe(1);
    const report = await connection.remote.explainSettings();
    expect(report.layers.filter((layer) => layer.writable).map((layer) => layer.id)).toEqual([
      'user',
    ]);
    expect(report.settings.find((each) => each.path === 'eywaria.connect')?.decidedBy).toBe(
      'flags',
    );
    await connection.remote.unsetSetting('user', 'toolchains.preferSystem');
    connection.close();
  });

  it('surveys and installs toolchains through the provisioner', async () => {
    const daemon = await start();
    const control = daemon.control;
    await expect(control.ensureToolchain('node')).resolves.toMatchObject({
      status: TOOLCHAIN_STATUS.READY,
      source: 'system',
    });
    await expect(control.ensureToolchain('nothing')).rejects.toThrow(/not a toolchain/);
  });

  it('refuses a second daemon while the first runs', async () => {
    await start();
    await expect(start()).rejects.toBeInstanceOf(DaemonAlreadyRunningError);
  });

  it('stops when a face asks, releasing its record', async () => {
    const daemon = await start();
    running.length = 0;
    await daemon.control.stop();
    await daemon.stopped;
    expect(existsSync(appHome().path(DAEMON_FILE))).toBe(false);
  });

  it('gives the browser a one-time link to its web face', async () => {
    const daemon = await start();
    expect(daemon.browserLink()).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/#ticket=[\w-]+$/);
  });
});
