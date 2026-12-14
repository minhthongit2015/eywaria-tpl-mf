import type { CommandSpec } from '@eywaria-libs/cli-kit';
import type { CliServices } from '../CliServices';
import { ensureDaemon } from '../daemon/ensureDaemon';

/**
 * Prints a one-time link to the web face, starting the daemon when none runs. Printed, not opened:
 * the person chooses the browser, and a shell with no desktop has none to open.
 */
export const openCommand: CommandSpec<CliServices> = {
  name: 'open',
  summary: 'print a one-time link that opens the web face signed in',
  async run(ctx) {
    const connection = await ensureDaemon(ctx.services.home, () =>
      ctx.out.note('starting the daemon'),
    );
    try {
      const url = await connection.remote.browserLink();
      ctx.out.result({ url }, () => ctx.out.line(url));
    } finally {
      connection.close();
    }
  },
};
