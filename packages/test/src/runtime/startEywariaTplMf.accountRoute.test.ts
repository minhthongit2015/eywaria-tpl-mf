import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { startEywariaTplMf, type EywariaTplMf } from '@eywaria-tpl-mf/runtime';
import { fakeProvisioner, freePort, isolateAppHome } from '../support';

isolateAppHome('account-route-suite');

const FACE_DOCUMENT = '<div id="app"></div>';
const running: EywariaTplMf[] = [];
const folders: string[] = [];

afterEach(async () => {
  for (const daemon of running.splice(0)) await daemon.stop();
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

describe('the web face the daemon serves, under the account pages', () => {
  it('answers every /account/* path with the face document, so a mailed link and a reload land on the app', async () => {
    const webRoot = mkdtempSync(path.join(tmpdir(), 'account-route-'));
    folders.push(webRoot);
    writeFileSync(path.join(webRoot, 'index.html'), FACE_DOCUMENT);
    const daemon = await startEywariaTplMf({
      flags: { control: { port: await freePort() }, eywaria: { connect: false } },
      toolchainProvisioner: fakeProvisioner(),
      services: [],
      webRoot,
    });
    running.push(daemon);
    const origin = new URL(daemon.browserLink()).origin;

    for (const route of ['/account/sign-in', '/account/verify-email?token=t', '/account/profile']) {
      const response = await fetch(`${origin}${route}`);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(FACE_DOCUMENT);
    }
  });
});
