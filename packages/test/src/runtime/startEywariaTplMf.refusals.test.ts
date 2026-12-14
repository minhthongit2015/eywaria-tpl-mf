import { readFileSync, statSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { connectControlEndpoint, type ControlEndpointConnection } from '@eywaria/control-endpoint';
import {
  CONTROL_SESSION_KEY_FILE,
  EYWARIA_TPL_MF_ERROR_CODE,
  eywariaTplMfErrorCodeOf,
  type EywariaTplMfControl,
} from '@eywaria-tpl-mf/core';
import { appHome, startEywariaTplMf, type EywariaTplMf } from '@eywaria-tpl-mf/runtime';
import { fakeProvisioner, freePort, isolateAppHome } from '../support';

isolateAppHome('daemon-refusals');

/**
 * Every refusal of the control crosses the socket as the daemon wrote it - its code and its
 * sentence - and never as LiteRPC's "RPC request failed", which is what a plain `Error` becomes.
 */
const running: EywariaTplMf[] = [];
const sockets: ControlEndpointConnection<EywariaTplMfControl>[] = [];

async function face() {
  const daemon = await startEywariaTplMf({
    flags: { control: { port: await freePort() }, eywaria: { connect: false } },
    toolchainProvisioner: fakeProvisioner(),
    services: [],
  });
  running.push(daemon);
  const connection = await connectControlEndpoint<EywariaTplMfControl>({
    url: daemon.record.url,
    token: daemon.record.token,
  });
  sockets.push(connection);
  return connection.remote;
}

afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.close();
  for (const daemon of running.splice(0)) await daemon.stop();
});

async function refusalOf(call: Promise<unknown>): Promise<{ code: unknown; message: string }> {
  try {
    await call;
  } catch (error) {
    return { code: eywariaTplMfErrorCodeOf(error), message: (error as Error).message };
  }
  throw new Error('the call was not refused');
}

describe('the control’s refusals, as a face receives them', () => {
  it('setSetting and unsetSetting: the layer’s refusal, in its words', async () => {
    const control = await face();
    for (const call of [
      control.setSetting('nowhere', 'station.id', 'x'),
      control.unsetSetting('nowhere', 'station.id'),
    ]) {
      const refusal = await refusalOf(call);
      expect(refusal.code).toBe(EYWARIA_TPL_MF_ERROR_CODE.SETTING_REFUSED);
      expect(refusal.message).not.toMatch(/RPC request failed/);
      expect(refusal.message).toContain('nowhere');
    }
  });

  it('ensureToolchain: an undeclared toolchain is named, with what is declared', async () => {
    const refusal = await refusalOf((await face()).ensureToolchain('nothing'));
    expect(refusal.code).toBe(EYWARIA_TPL_MF_ERROR_CODE.TOOLCHAIN_UNKNOWN);
    expect(refusal.message).toMatch(/"nothing" is not a toolchain this app declares \(node/);
  });

  it('on: an event the daemon does not announce', async () => {
    const refusal = await refusalOf((await face()).on('other' as never, () => undefined));
    expect(refusal.code).toBe(EYWARIA_TPL_MF_ERROR_CODE.EVENT_UNKNOWN);
  });
});

describe('the browser session key', () => {
  it('is made on the first start, owner-only, and kept for the next', async () => {
    await face();
    const file = appHome().path(CONTROL_SESSION_KEY_FILE);
    const key = readFileSync(file, 'utf8');
    if (process.platform !== 'win32') expect(statSync(file).mode & 0o777).toBe(0o600);
    for (const socket of sockets.splice(0)) socket.close();
    for (const daemon of running.splice(0)) await daemon.stop();

    await face();
    expect(readFileSync(file, 'utf8')).toBe(key);
  });
});
