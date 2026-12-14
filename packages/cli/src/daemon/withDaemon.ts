import type { CommandContext } from '@eywaria-libs/cli-kit';
import type { EywariaTplMfControl } from '@eywaria-tpl-mf/core';
import type { CliServices } from '../CliServices';
import { ensureDaemon } from './ensureDaemon';

/**
 * Runs `use` against the daemon's control - started first when none runs - and closes the
 * connection after. A refusal it meets is answered by the CLI's `expectedError`
 * (`daemonRefusalAsCliError`), like every other command's.
 */
export async function withDaemon<T>(
  ctx: CommandContext<CliServices>,
  use: (control: EywariaTplMfControl) => Promise<T>,
): Promise<T> {
  const connection = await ensureDaemon(ctx.services.home, () =>
    ctx.out.note('starting the daemon'),
  );
  try {
    return await use(connection.remote);
  } finally {
    connection.close();
  }
}
