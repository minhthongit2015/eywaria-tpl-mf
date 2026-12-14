import type { CommandSpec } from '@eywaria-libs/cli-kit';
import type { CliServices } from '../CliServices';
import { connectToDaemon } from '../daemon/connectToDaemon';
import { waitForDaemonToClose } from '../daemon/waitForDaemonToClose';

const STOP_TIMEOUT_MS = 15_000;

export const stopCommand: CommandSpec<CliServices> = {
  name: 'stop',
  summary: 'stop the running daemon',
  async run(ctx) {
    const connection = await connectToDaemon(ctx.services.home);
    if (!connection) {
      ctx.out.result({ running: false }, () => ctx.out.line('not running'));
      return;
    }
    const closed = waitForDaemonToClose(connection, ctx.services.home, STOP_TIMEOUT_MS);
    // Read below; observed here so a `stop` call that fails first leaves no unhandled rejection.
    closed.catch(() => undefined);
    try {
      await connection.remote.stop();
      await closed;
    } finally {
      connection.close();
    }
    ctx.out.result({ running: false, stopped: true }, () => ctx.out.line('stopped'));
  },
};
