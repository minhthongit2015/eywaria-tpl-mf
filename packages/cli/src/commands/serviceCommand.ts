import { findDaemon } from '@eywaria-libs/app-platform/daemon';
import { createAppService, type AppService } from '@eywaria-libs/app-platform/service';
import { CliError, ExitCode, type CommandSpec } from '@eywaria-libs/cli-kit';
import { APP_INFO } from '@eywaria-tpl-mf/core';
import type { CliServices } from '../CliServices';
import { daemonProgram } from '../daemon/daemonProgram';
import { EYWARIA_TPL_MF_EXIT_CODE } from '../exit/EYWARIA_TPL_MF_EXIT_CODE';

/** A service keeps the arguments it was installed with, so it must run a build, never a watcher over source. */
const SOURCE_ENTRY = /\.[cm]?tsx?$/;

function serviceOf(services: CliServices): AppService {
  return createAppService(services.home, {
    description: `${APP_INFO.name} daemon`,
    program: daemonProgram(),
    ...(services.serviceManager === undefined ? {} : { manager: services.serviceManager }),
  });
}

/**
 * The daemon kept running by the operating system: registered with the person's own supervisor
 * (launchd on macOS, a systemd user unit on Linux, a logon task on Windows) so it starts when they
 * log in and comes back after a crash. `stop` of the app still means stop - a clean exit is not
 * restarted - and `service stop` ends it without un-registering it.
 *
 * Two daemons never run at once (`claimDaemon`), so a service started while another daemon runs
 * would fail and be restarted for ever: `install` leaves it for the next login then, and `start`
 * refuses, each saying what to stop first.
 */
export const serviceCommand: CommandSpec<CliServices> = {
  name: 'service',
  summary: 'run the daemon from login, kept alive by the operating system',
  commands: [
    {
      name: 'install',
      summary: 'register the daemon with the system, and start it now',
      options: {
        'no-start': {
          type: 'boolean',
          description: 'register it, and leave it to start at your next login',
        },
      },
      examples: [
        { command: 'service install', description: 'register and start it' },
        { command: 'service install --no-start', description: 'register it for the next login' },
      ],
      async run(ctx, args) {
        if (SOURCE_ENTRY.test(process.argv[1] ?? ''))
          throw new CliError(
            ExitCode.USAGE,
            'a service runs a build, not source files',
            'pnpm build, then: node packages/cli/dist/cli.js service install',
          );
        const running = findDaemon(ctx.services.home);
        const start = !args.flag('no-start') && running === undefined;
        if (running && !args.flag('no-start'))
          ctx.out.note(
            `a daemon is already running (pid ${running.pid}): the service starts at your next login; run \`stop\` then \`service start\` to hand over now`,
          );
        const service = serviceOf(ctx.services);
        const installation = await service.install({ start });
        ctx.out.result(
          {
            installed: true,
            started: installation.started,
            manager: installation.manager,
            definition: installation.definition,
            log: service.spec.logFile,
          },
          () => {
            ctx.out.line(`installed (${installation.manager}): ${installation.definition}`);
            ctx.out.line(installation.started ? 'started' : 'starts at your next login');
            ctx.out.line(`log: ${service.spec.logFile}`);
          },
        );
      },
    },
    {
      name: 'uninstall',
      summary: 'stop the daemon and remove the registration',
      async run(ctx) {
        const removed = await serviceOf(ctx.services).uninstall();
        ctx.out.result({ removed }, () => ctx.out.line(removed ? 'uninstalled' : 'not installed'));
      },
    },
    {
      name: 'start',
      summary: 'start the registered daemon now',
      async run(ctx) {
        const service = serviceOf(ctx.services);
        const running = findDaemon(ctx.services.home);
        if (running && !(await service.status()).running)
          throw new CliError(
            ExitCode.FAILED,
            `a daemon is already running (pid ${running.pid}), and two cannot run at once`,
            'stop it first: stop',
          );
        await service.start();
        ctx.out.result({ started: true }, () => ctx.out.line('started'));
      },
    },
    {
      name: 'stop',
      summary: 'end the daemon; it stays registered and returns at your next login',
      async run(ctx) {
        await serviceOf(ctx.services).stop();
        ctx.out.result({ stopped: true }, () => ctx.out.line('stopped'));
      },
    },
    {
      name: 'restart',
      summary: 'start the registered daemon again',
      async run(ctx) {
        await serviceOf(ctx.services).restart();
        ctx.out.result({ restarted: true }, () => ctx.out.line('restarted'));
      },
    },
    {
      name: 'status',
      summary: 'whether the daemon is registered and running (exit 3 when it is not running)',
      async run(ctx) {
        const service = serviceOf(ctx.services);
        const status = await service.status();
        ctx.out.result(
          { ...status, manager: service.manager.kind, log: service.spec.logFile },
          () => {
            ctx.out.line(
              `${status.installed ? 'installed' : 'not installed'}, ${status.running ? `running${status.pid === undefined ? '' : ` (pid ${status.pid})`}` : 'not running'}`,
            );
            if (status.lastExitCode !== undefined)
              ctx.out.line(`last exit code: ${status.lastExitCode}`);
            ctx.out.line(`${service.manager.kind}: ${status.definition}`);
            ctx.out.line(`log: ${service.spec.logFile}`);
          },
        );
        return status.running ? undefined : EYWARIA_TPL_MF_EXIT_CODE.NOT_RUNNING;
      },
    },
  ],
};
