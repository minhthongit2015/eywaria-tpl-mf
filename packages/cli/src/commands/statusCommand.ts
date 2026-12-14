import { CliError, ExitCode, type CommandSpec } from '@eywaria-libs/cli-kit';
import { APP_INFO } from '@eywaria-tpl-mf/core';
import type { CliServices } from '../CliServices';
import { connectToDaemon } from '../daemon/connectToDaemon';
import { EYWARIA_TPL_MF_EXIT_CODE } from '../exit/EYWARIA_TPL_MF_EXIT_CODE';
import { renderStatusFrame } from '../view/renderStatusFrame';
import { watchDaemon } from '../view/watchDaemon';

export const statusCommand: CommandSpec<CliServices> = {
  name: 'status',
  summary: 'show the daemon, its Eywaria connection, toolchains and activity',
  options: {
    watch: {
      type: 'boolean',
      short: 'w',
      description: 'keep the view on screen, redrawn on every change',
    },
  },
  async run(ctx, args) {
    const connection = await connectToDaemon(ctx.services.home);
    if (!connection) {
      ctx.out.result({ running: false }, () => ctx.out.line('not running'));
      return EYWARIA_TPL_MF_EXIT_CODE.NOT_RUNNING;
    }
    try {
      if (args.flag('watch')) {
        if (!ctx.terminal.stdout.isTTY || ctx.out.json) {
          throw new CliError(
            ExitCode.USAGE,
            '--watch draws on a terminal',
            'drop --watch, or --json',
          );
        }
        const closed = new Promise<void>((resolve) => {
          connection.onClosed(resolve);
          ctx.signal.addEventListener('abort', () => resolve(), { once: true });
          process.once('SIGINT', () => resolve());
        });
        await watchDaemon(connection.remote, process.stdout, APP_INFO.name, closed);
        return;
      }
      const state = await connection.remote.status();
      ctx.out.result({ running: true, ...state }, () => {
        for (const line of renderStatusFrame(state, APP_INFO.name)) ctx.out.line(line);
      });
    } finally {
      connection.close();
    }
  },
};
