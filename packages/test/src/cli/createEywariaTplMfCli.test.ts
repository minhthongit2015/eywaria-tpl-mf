import { describe, expect, it } from 'vitest';
import { createTestTerminal } from '@eywaria-libs/cli-kit/testing';
import { createEywariaTplMfCli } from '@eywaria-tpl-mf/cli';
import { isolateAppHome } from '../support';

isolateAppHome('cli-suite');

describe('the CLI with no daemon running', () => {
  it('says so, as JSON, with the not-running exit code', async () => {
    const terminal = createTestTerminal();
    const code = await createEywariaTplMfCli({ terminal: terminal.options }).run([
      'status',
      '--json',
    ]);
    expect(code).toBe(3);
    expect(JSON.parse(terminal.stdout.plain)).toEqual({ running: false });
  });

  it('explains every setting from the files, without starting a daemon', async () => {
    const terminal = createTestTerminal();
    const code = await createEywariaTplMfCli({ terminal: terminal.options }).run([
      'settings',
      'explain',
      'control.port',
      '--json',
    ]);
    expect(code).toBe(0);
    expect(JSON.parse(terminal.stdout.plain)).toMatchObject({ path: 'control.port', value: 4460 });
  });
});
