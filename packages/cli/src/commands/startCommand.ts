import { CliError, ExitCode, type CommandSpec } from '@eywaria-libs/cli-kit';
import { DaemonAlreadyRunningError } from '@eywaria-libs/app-platform/daemon';
import { APP_INFO } from '@eywaria-tpl-mf/core';
import { startEywariaTplMf } from '@eywaria-tpl-mf/runtime';
import type { CliServices } from '../CliServices';
import { connectToDaemon } from '../daemon/connectToDaemon';
import { startDetachedDaemon } from '../daemon/startDetachedDaemon';
import { watchDaemon } from '../view/watchDaemon';

const VIEWS = ['terminal', 'browser', 'none'] as const;

/**
 * Runs the daemon in this process until Ctrl+C, or - with `--detach` - as a process of its own.
 *
 * What the person watches it with is `--view`: `terminal` redraws the state in place on every
 * change; `browser` prints a one-time link that opens the web face signed in (nothing is opened
 * for them - a window appearing unasked is a surprise, and on a server there is none to open);
 * `none` prints where it listens and stays quiet.
 */
export const startCommand: CommandSpec<CliServices> = {
  name: 'start',
  summary: 'run the daemon (foreground, or --detach)',
  options: {
    detach: {
      type: 'boolean',
      short: 'd',
      description: 'run it as a process of its own and return',
    },
    view: {
      type: 'string',
      choices: VIEWS,
      description: 'how to watch it: terminal (default at a terminal), browser, none',
    },
    host: { type: 'string', placeholder: 'address', description: 'listen here (control.host)' },
    port: {
      type: 'string',
      placeholder: 'port',
      description: 'listen on this port (control.port)',
    },
    expose: {
      type: 'boolean',
      description: 'allow a --host beyond loopback; the token is still required',
    },
    'allow-origin': {
      type: 'string',
      multiple: true,
      placeholder: 'origin',
      description: 'a development server proxying to the daemon whose pages may sign in',
    },
  },
  examples: [
    { command: 'start', description: 'run it here, watching it redraw' },
    { command: 'start --detach', description: 'run it in the background' },
    { command: 'start --view browser', description: 'run it and print a link to its web face' },
  ],
  async run(ctx, args) {
    const view = args.string('view') ?? (ctx.terminal.stdout.isTTY ? 'terminal' : 'none');
    const port = args.number('port', { min: 1, max: 65535, integer: true });
    const host = args.string('host');
    const flags = {
      control: {
        ...(host === undefined ? {} : { host }),
        ...(port === undefined ? {} : { port }),
      },
    };
    const forwarded = [
      ...(host === undefined ? [] : ['--host', host]),
      ...(port === undefined ? [] : ['--port', String(port)]),
      ...(args.flag('expose') ? ['--expose'] : []),
      ...args.strings('allow-origin').flatMap((origin) => ['--allow-origin', origin]),
    ];

    if (args.flag('detach')) {
      const running = await connectToDaemon(ctx.services.home);
      if (running) {
        running.close();
        throw new CliError(
          ExitCode.FAILED,
          'The daemon is already running.',
          'stop it first, or use it',
        );
      }
      const record = await startDetachedDaemon(ctx.services.home, forwarded);
      ctx.out.result({ running: true, pid: record.pid, url: record.url }, () =>
        ctx.out.line(`started (pid ${record.pid}) - ${record.url}`),
      );
      return;
    }

    let daemon;
    try {
      daemon = await startEywariaTplMf({
        workspaceRoot: ctx.services.workspaceRoot,
        flags,
        exposeBeyondLoopback: args.flag('expose'),
        allowedOrigins: args.strings('allow-origin'),
      });
    } catch (error) {
      if (error instanceof DaemonAlreadyRunningError) {
        throw new CliError(
          ExitCode.FAILED,
          `The daemon is already running (pid ${error.running.pid}).`,
          'use it - every command reaches it - or stop it first',
        );
      }
      throw error;
    }
    const stopOnSignal = (): void => void daemon.stop();
    process.once('SIGINT', stopOnSignal);
    process.once('SIGTERM', stopOnSignal);
    ctx.signal.addEventListener('abort', stopOnSignal, { once: true });

    const state = await daemon.control.status();
    if (view === 'terminal') {
      await watchDaemon(daemon.control, process.stdout, APP_INFO.name, daemon.stopped);
    } else {
      ctx.out.note(`listening on ${state.webUrl} (pid ${state.pid})`);
      if (view === 'browser') ctx.out.line(daemon.browserLink());
      await daemon.stopped;
    }
    process.off('SIGINT', stopOnSignal);
    process.off('SIGTERM', stopOnSignal);
    ctx.out.note('stopped');
  },
};
