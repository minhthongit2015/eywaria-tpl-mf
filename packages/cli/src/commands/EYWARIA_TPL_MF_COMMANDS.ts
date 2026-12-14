import type { CommandSpec } from '@eywaria-libs/cli-kit';
import type { CliServices } from '../CliServices';
import { openCommand } from './openCommand';
import { serviceCommand } from './serviceCommand';
import { settingsCommand } from './settingsCommand';
import { startCommand } from './startCommand';
import { statusCommand } from './statusCommand';
import { stopCommand } from './stopCommand';
import { toolchainsCommand } from './toolchainsCommand';

/**
 * Every command of the CLI - **where an app adds one**: a `CommandSpec` in its own file under
 * `commands/`, listed here. A command that needs the daemon reaches it with `ensureDaemon` (which
 * starts it) or `connectToDaemon` (which does not), and calls `EywariaTplMfControl`.
 */
export const EYWARIA_TPL_MF_COMMANDS: readonly CommandSpec<CliServices>[] = [
  startCommand,
  stopCommand,
  statusCommand,
  serviceCommand,
  settingsCommand,
  toolchainsCommand,
  openCommand,
];
