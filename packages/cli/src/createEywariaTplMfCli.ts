import type { ServiceManager } from '@eywaria-libs/app-platform/service';
import { CliApp } from '@eywaria-libs/cli-kit';
import type { TerminalOptions } from '@eywaria-libs/cli-kit';
import { APP_INFO } from '@eywaria-tpl-mf/core';
import { appHome } from '@eywaria-tpl-mf/runtime';
import type { CliServices } from './CliServices';
import { EYWARIA_TPL_MF_COMMANDS } from './commands/EYWARIA_TPL_MF_COMMANDS';
import { daemonRefusalAsCliError } from './exit/daemonRefusalAsCliError';
import { serviceFailureAsCliError } from './exit/serviceFailureAsCliError';

/**
 * The CLI face. A bare run at a terminal opens the interactive shell; anywhere else every command
 * is scripted: `--json` on stdout, `--no-input` never prompts, and the exit code says how it went.
 */
export function createEywariaTplMfCli(
  options: { readonly terminal?: TerminalOptions; readonly serviceManager?: ServiceManager } = {},
) {
  return new CliApp<CliServices>({
    name: APP_INFO.id,
    summary: APP_INFO.description,
    version: APP_INFO.version,
    json: true,
    services: ({ cwd }) => ({
      home: appHome(),
      workspaceRoot: cwd,
      ...(options.serviceManager === undefined ? {} : { serviceManager: options.serviceManager }),
    }),
    commands: EYWARIA_TPL_MF_COMMANDS,
    expectedError: (error) => daemonRefusalAsCliError(error) ?? serviceFailureAsCliError(error),
    interactive: {
      featured: ['status', 'start --detach', 'settings explain', 'toolchains list', 'open'],
    },
    ...(options.terminal === undefined ? {} : { terminal: options.terminal }),
  });
}
