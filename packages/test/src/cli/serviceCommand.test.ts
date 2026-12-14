import path from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it } from 'vitest';
import { claimDaemon } from '@eywaria-libs/app-platform/daemon';
import { createTestTerminal } from '@eywaria-libs/cli-kit/testing';
import { createEywariaTplMfCli } from '@eywaria-tpl-mf/cli';
import { appHome } from '@eywaria-tpl-mf/runtime';
import { isolateAppHome, recordingServiceManager } from '../support';

isolateAppHome('cli-service');

const claims: { release(): void }[] = [];
const originalEntry = process.argv[1];
afterEach(() => {
  for (const claim of claims.splice(0)) claim.release();
  process.argv[1] = originalEntry as string;
});

function cliOver(serviceManager = recordingServiceManager()) {
  const terminal = createTestTerminal({ tty: false });
  const cli = createEywariaTplMfCli({ terminal: terminal.options, serviceManager });
  return { cli, terminal, serviceManager };
}

/** A daemon of this app that is "running": its record in the home, held by this live process. */
function aDaemonIsRunning(): void {
  claims.push(
    claimDaemon(appHome(), {
      pid: process.pid,
      url: 'ws://127.0.0.1:1/control',
      token: 't',
      startedAt: new Date().toISOString(),
    }),
  );
}

describe('service install', () => {
  it('registers this same program as `start --view none`, under the app id, with a log in its home, and starts it', async () => {
    const { cli, terminal, serviceManager } = cliOver();

    expect(await cli.run(['service', 'install', '--json'])).toBe(0);

    const { spec, options } = serviceManager.installed!;
    expect(spec.id).toBe(appHome().appId);
    expect(spec.program.executable).toBe(process.execPath);
    expect(spec.program.args.slice(-3)).toEqual(['start', '--view', 'none']);
    expect(spec.restart).toBe('on-failure');
    expect(spec.logFile).toBe(appHome().path('logs', 'service.log'));
    expect(options).toEqual({ start: true });
    expect(JSON.parse(terminal.stdout.plain)).toMatchObject({ installed: true, started: true });
  });

  it('leaves it for the next login with --no-start', async () => {
    const { cli, serviceManager } = cliOver();
    expect(await cli.run(['service', 'install', '--no-start'])).toBe(0);
    expect(serviceManager.installed!.options).toEqual({ start: false });
  });

  it('does not start a second daemon over a running one: it registers for the next login and says so', async () => {
    aDaemonIsRunning();
    const { cli, terminal, serviceManager } = cliOver();
    expect(await cli.run(['service', 'install'])).toBe(0);
    expect(serviceManager.installed!.options).toEqual({ start: false });
    expect(terminal.stderr.plain).toContain('already running');
  });

  it('refuses to register source files, which a watcher (not the system) is meant to run', async () => {
    process.argv[1] = path.join(tmpdir(), 'main.ts');
    const { cli, terminal, serviceManager } = cliOver();
    expect(await cli.run(['service', 'install'])).toBe(2);
    expect(terminal.stderr.plain).toContain('a build, not source files');
    expect(serviceManager.asked).toEqual([]);
  });
});

describe('service start, stop, restart and uninstall', () => {
  it('act on the registered service by its id', async () => {
    const { cli, serviceManager } = cliOver(
      recordingServiceManager({ installed: true, running: false }),
    );
    const id = appHome().appId;
    expect(await cli.run(['service', 'start'])).toBe(0);
    expect(await cli.run(['service', 'stop'])).toBe(0);
    expect(await cli.run(['service', 'restart'])).toBe(0);
    expect(await cli.run(['service', 'uninstall'])).toBe(0);
    expect(serviceManager.asked).toEqual([
      `start ${id}`,
      `stop ${id}`,
      `restart ${id}`,
      `uninstall ${id}`,
    ]);
  });

  it('say what to do first, with the service exit code, when nothing is installed', async () => {
    const { cli, terminal } = cliOver();
    expect(await cli.run(['service', 'start'])).toBe(5);
    expect(terminal.stderr.plain).toContain('is not installed');
    expect(terminal.stderr.plain).toContain('service install');
    expect(terminal.stderr.plain).not.toMatch(/\n\s+at /);
  });

  it('start refuses while another daemon runs that the service did not start', async () => {
    aDaemonIsRunning();
    const { cli, terminal, serviceManager } = cliOver(
      recordingServiceManager({ installed: true, running: false }),
    );
    expect(await cli.run(['service', 'start'])).toBe(1);
    expect(terminal.stderr.plain).toContain('two cannot run at once');
    expect(serviceManager.asked).toEqual([]);
  });

  it('uninstall says whether there was anything to remove', async () => {
    const { cli, terminal } = cliOver();
    expect(await cli.run(['service', 'uninstall', '--json'])).toBe(0);
    expect(JSON.parse(terminal.stdout.plain)).toEqual({ removed: false });
  });
});

describe('service status', () => {
  it('exits with the not-running code unless the service runs, and says what it knows', async () => {
    const stopped = cliOver(recordingServiceManager({ installed: true, running: false }));
    expect(await stopped.cli.run(['service', 'status', '--json'])).toBe(3);
    expect(JSON.parse(stopped.terminal.stdout.plain)).toMatchObject({
      installed: true,
      running: false,
      manager: 'launchd',
    });

    const running = cliOver(recordingServiceManager({ installed: true, running: true, pid: 4242 }));
    expect(await running.cli.run(['service', 'status'])).toBe(0);
    expect(running.terminal.stdout.plain).toContain('installed, running (pid 4242)');
  });
});
