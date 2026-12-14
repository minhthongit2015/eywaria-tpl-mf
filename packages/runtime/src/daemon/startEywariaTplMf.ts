import { randomBytes } from 'node:crypto';
import {
  claimDaemon,
  DaemonAlreadyRunningError,
  findDaemon,
  type DaemonClaim,
} from '@eywaria-libs/app-platform/daemon';
import {
  sessionKeyAt,
  startControlEndpointHost,
  type ControlEndpointHost,
} from '@eywaria/control-endpoint/node';
import {
  ACTIVITY_LEVEL,
  APP_INFO,
  CONTROL_SESSION_COOKIE,
  CONTROL_SESSION_KEY_FILE,
  DaemonStateStoreImpl,
  EYWARIA_CONNECTION_STATUS,
} from '@eywaria-tpl-mf/core';
import { createEywariaTplMfControl } from '../control/createEywariaTplMfControl';
import { appHome } from '../home/appHome';
import { fingerprintSettings } from '../settings/fingerprintSettings';
import { openEywariaTplMfSettings } from '../settings/openEywariaTplMfSettings';
import { watchSettingsFiles } from '@eywaria-libs/app-platform/settings';
import { EYWARIA_TPL_MF_TOOLCHAINS } from '../toolchains/EYWARIA_TPL_MF_TOOLCHAINS';
import { ToolchainServiceImpl } from '../toolchains/ToolchainServiceImpl';
import { resolveWebRoot } from '../web/resolveWebRoot';
import { composeDaemonServices } from './composeDaemonServices';
import type { DaemonService } from './DaemonService';
import type { EywariaTplMf } from './EywariaTplMf';
import type { EywariaTplMfOptions } from './EywariaTplMfOptions';

/** Where a face on this machine reaches a daemon listening on every interface. */
const LOOPBACK = '127.0.0.1';

/**
 * Starts the app's one daemon in this process - the composition root of the runtime.
 *
 * In order: refuse when one is already running (its record says where); open the settings; build
 * the state store, the toolchains and the control; start the control endpoint (the control socket
 * and the web face on one port); claim `daemon.json`, which is what makes every face find it; then
 * start the services `composeDaemonServices` lists. Stopping undoes it in reverse, releasing the
 * record last but one, so a face never finds a record for a daemon that no longer answers.
 */
export async function startEywariaTplMf(options: EywariaTplMfOptions = {}): Promise<EywariaTplMf> {
  const home = options.home ?? appHome();
  const running = findDaemon(home);
  if (running) throw new DaemonAlreadyRunningError(running);

  const settings = openEywariaTplMfSettings(home, {
    ...(options.workspaceRoot === undefined ? {} : { workspaceRoot: options.workspaceRoot }),
    ...(options.flags === undefined ? {} : { flags: options.flags }),
    ...(options.env === undefined ? {} : { env: options.env }),
  });
  const { host, port } = settings.current().values.control;
  const reachAt = host === '0.0.0.0' || host === '::' ? LOOPBACK : host;
  const startedAt = new Date().toISOString();
  const token = randomBytes(32).toString('base64url');

  const store = new DaemonStateStoreImpl(
    {
      appId: APP_INFO.id,
      version: APP_INFO.version,
      pid: process.pid,
      startedAt,
      controlUrl: `ws://${reachAt}:${port}/control`,
      webUrl: `http://${reachAt}:${port}/`,
    },
    { status: EYWARIA_CONNECTION_STATUS.CONNECTING, eywarianId: APP_INFO.id, since: startedAt },
  );
  const toolchains = new ToolchainServiceImpl({
    store,
    specs: EYWARIA_TPL_MF_TOOLCHAINS,
    root: home.ensure('toolchains'),
    preferSystem: settings.current().values.toolchains.preferSystem,
    ...(options.toolchainProvisioner === undefined
      ? {}
      : { provisioner: options.toolchainProvisioner }),
  });

  let endpoint: ControlEndpointHost | undefined;
  let claim: DaemonClaim | undefined;
  let stopping: Promise<void> | undefined;
  let announceStopped: () => void = () => undefined;
  const stopped = new Promise<void>((resolve) => {
    announceStopped = resolve;
  });
  const services: readonly DaemonService[] = options.services ?? composeDaemonServices();
  const started: DaemonService[] = [];
  const unwatch: (() => void)[] = [];

  const browserLink = (): string => {
    if (!endpoint) throw new Error('the daemon has not started its web face yet');
    return endpoint.issueBrowserLink().url.replace(`//${host}:`, `//${reachAt}:`);
  };
  const stop = (): Promise<void> => {
    stopping ??= (async () => {
      store.record({ level: ACTIVITY_LEVEL.INFO, source: 'daemon', message: 'stopping' });
      for (const dispose of unwatch.splice(0)) dispose();
      for (const service of started.splice(0).reverse()) {
        await service.stop().catch(() => undefined);
      }
      claim?.release();
      await endpoint?.close();
      announceStopped();
    })();
    return stopping;
  };
  const control = createEywariaTplMfControl({ store, settings, toolchains, browserLink, stop });

  try {
    endpoint = await startControlEndpointHost({
      target: control,
      token,
      host,
      port,
      cookieName: CONTROL_SESSION_COOKIE,
      // Kept in the home, so a page that held a session keeps it across a restart of the daemon.
      sessionKey: sessionKeyAt(home.path(CONTROL_SESSION_KEY_FILE)),
      ...(options.exposeBeyondLoopback === undefined
        ? {}
        : { exposeBeyondLoopback: options.exposeBeyondLoopback }),
      ...(options.allowedOrigins === undefined ? {} : { allowedOrigins: options.allowedOrigins }),
      ...((options.webRoot ?? resolveWebRoot()) === undefined
        ? {}
        : { webRoot: options.webRoot ?? resolveWebRoot() }),
    });
    claim = claimDaemon(home, {
      pid: process.pid,
      url: store.snapshot().controlUrl,
      token,
      startedAt,
      version: APP_INFO.version,
    });
  } catch (error) {
    await endpoint?.close();
    if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
      throw new Error(
        `Port ${port} is taken by another program. Choose another with --port, or the control.port setting.`,
        { cause: error },
      );
    }
    throw error;
  }

  let fingerprint = fingerprintSettings(settings.current());
  unwatch.push(
    settings.onChange((resolved) => {
      // Announced on every reload - a write through a face is followed by the file watcher's
      // reload of the same file - so only a change in what the layers say is a change.
      const next = fingerprintSettings(resolved);
      if (next === fingerprint) return;
      fingerprint = next;
      store.markSettingsChanged();
      store.record({ level: ACTIVITY_LEVEL.INFO, source: 'settings', message: 'settings changed' });
    }),
    watchSettingsFiles(settings),
  );
  store.record({
    level: ACTIVITY_LEVEL.INFO,
    source: 'daemon',
    message: `listening on ${store.snapshot().webUrl}`,
  });
  const context = { home, settings, store, toolchains, control };
  for (const service of services) {
    await service.start(context);
    started.push(service);
  }
  void toolchains.survey();

  return {
    record: claim.record,
    control,
    browserLink,
    stopped,
    stop,
  };
}
