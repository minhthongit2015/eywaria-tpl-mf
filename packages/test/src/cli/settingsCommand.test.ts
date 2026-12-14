import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestTerminal } from '@eywaria-libs/cli-kit/testing';
import { createEywariaTplMfCli } from '@eywaria-tpl-mf/cli';
import { APP_INFO, describeSettingsPlace } from '@eywaria-tpl-mf/core';
import { isolateAppHome } from '../support';

const home = isolateAppHome('cli-settings');
const userFile = path.join(home, APP_INFO.id, 'config.json');
const PORT_FROM_ENV = `${APP_INFO.id.toUpperCase().replaceAll('-', '_')}__CONTROL__PORT`;

afterEach(() => {
  delete process.env[PORT_FROM_ENV];
});

async function run(...argv: string[]) {
  const terminal = createTestTerminal();
  const code = await createEywariaTplMfCli({ terminal: terminal.options }).run(argv);
  return { code, out: terminal.stdout.plain.trimEnd().split('\n') };
}

/** `set` and `unset` say what they changed, in which file, and what the setting is now. */
describe('settings set and unset', () => {
  it('unset where the file says nothing says nothing changed, and names the default', async () => {
    const declared = JSON.parse(
      (await run('settings', 'explain', 'control.port', '--json')).out.join('\n'),
    );
    const { code, out } = await run('settings', 'unset', 'control.port');

    expect(code).toBe(0);
    expect(out).toEqual([
      `Your settings (${userFile}) had nothing at control.port, so nothing changed.`,
      `control.port is ${declared.value}, the default.`,
    ]);
  });

  it('set says where the value went; unset says what it removed and what decides now', async () => {
    const set = await run('settings', 'set', 'control.port', '4479');
    const unset = await run('settings', 'unset', 'control.port');

    expect(set.out).toEqual([`Set control.port to 4479 in your settings (${userFile}).`]);
    expect(unset.out[0]).toBe(`Removed control.port from your settings (${userFile}).`);
    expect(unset.out[1]).toMatch(/^control\.port is now \d+, the default\.$/);
  });

  it('set under a layer above says which layer still decides, and what the value still is', async () => {
    process.env[PORT_FROM_ENV] = '4499';
    const { out } = await run('settings', 'set', 'control.port', '4471');
    await run('settings', 'unset', 'control.port');

    const environment = describeSettingsPlace({ layer: 'env', source: '' });
    expect(out).toEqual([
      `Set control.port to 4471 in your settings (${userFile}).`,
      `${environment.charAt(0).toUpperCase()}${environment.slice(1)} overrides it, so control.port is still 4499.`,
    ]);
  });

  it('refuses a key inside a setting that holds no record', async () => {
    expect((await run('settings', 'get', 'control.port.x')).code).toBe(2);
  });
});
