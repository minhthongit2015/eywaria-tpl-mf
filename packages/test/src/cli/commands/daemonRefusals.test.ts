import { afterEach, describe, expect, it } from 'vitest';
import { createTestTerminal } from '@eywaria-libs/cli-kit/testing';
import { createEywariaTplMfCli } from '@eywaria-tpl-mf/cli';
import {
  EYWARIA_TPL_MF_ERROR_CODE,
  EywariaTplMfFailure,
  type EywariaTplMfControl,
} from '@eywaria-tpl-mf/core';
import { isolateAppHome, serveControl } from '../../support';

isolateAppHome('cli-daemon-refusals');

const served: { close(): Promise<void> }[] = [];
afterEach(async () => {
  for (const each of served.splice(0)) await each.close();
});

async function cliOver(control: Partial<EywariaTplMfControl>) {
  served.push(await serveControl(control));
  const terminal = createTestTerminal({ tty: false });
  return { terminal, cli: createEywariaTplMfCli({ terminal: terminal.options }) };
}

/**
 * Every command that reaches the daemon answers its refusal the same way - declared once, as the
 * CLI's `expectedError` - including the ones that open their own connection rather than going
 * through `withDaemon` (`toolchains ensure` follows progress events on it).
 */
describe('a daemon refusal, whichever command meets it', () => {
  it('toolchains ensure: the sentence, exit 4, no stack', async () => {
    const { cli, terminal } = await cliOver({
      on: async () => undefined,
      off: async () => undefined,
      ensureToolchain: async () => {
        throw new EywariaTplMfFailure(
          EYWARIA_TPL_MF_ERROR_CODE.TOOLCHAIN_FAILED,
          'Node.js could not be installed: offline',
        );
      },
    } as Partial<EywariaTplMfControl>);

    expect(await cli.run(['toolchains', 'ensure', 'node'])).toBe(4);
    expect(terminal.stderr.plain).toContain('Node.js could not be installed: offline');
    expect(terminal.stderr.plain).not.toMatch(/\n\s+at /);
  });

  it('a refusal under --json is { error, exitCode } on stdout', async () => {
    const { cli, terminal } = await cliOver({
      on: async () => undefined,
      off: async () => undefined,
      ensureToolchain: async () => {
        throw new EywariaTplMfFailure(
          EYWARIA_TPL_MF_ERROR_CODE.TOOLCHAIN_UNKNOWN,
          'no toolchain "nope"',
        );
      },
    } as Partial<EywariaTplMfControl>);

    expect(await cli.run(['toolchains', 'ensure', 'nope', '--json'])).toBe(4);
    expect(JSON.parse(terminal.stdout.plain)).toEqual({
      error: 'no toolchain "nope"',
      exitCode: 4,
    });
  });
});
