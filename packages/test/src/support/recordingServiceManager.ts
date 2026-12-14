import type {
  ServiceInstallation,
  ServiceInstallOptions,
  ServiceManager,
  ServiceSpec,
  ServiceStatus,
} from '@eywaria-libs/app-platform/service';
import { ServiceNotInstalledError } from '@eywaria-libs/app-platform/service';

/**
 * The operating system's service manager, replaced: it remembers what it was asked and answers as
 * a machine that has the service installed (or not), so a CLI suite never registers anything on the
 * machine it runs on.
 */
export interface RecordingServiceManager extends ServiceManager {
  /** Every call, as `verb` or `verb <id>`, in order. */
  readonly asked: string[];
  /** The spec and options of the last `install`. */
  installed: { spec: ServiceSpec; options: ServiceInstallOptions | undefined } | undefined;
  /** What `status` says; `start`, `stop` and `restart` refuse while it is not installed. */
  state: { installed: boolean; running: boolean; pid?: number };
}

export function recordingServiceManager(
  state: RecordingServiceManager['state'] = { installed: false, running: false },
): RecordingServiceManager {
  const manager: RecordingServiceManager = {
    kind: 'launchd',
    asked: [],
    installed: undefined,
    state,
    async install(spec, options): Promise<ServiceInstallation> {
      manager.asked.push('install');
      manager.installed = { spec, options };
      manager.state = { installed: true, running: options?.start ?? true };
      return {
        id: spec.id,
        manager: 'launchd',
        definition: 'the-definition',
        started: options?.start ?? true,
      };
    },
    async uninstall(id) {
      manager.asked.push(`uninstall ${id}`);
      const was = manager.state.installed;
      manager.state = { installed: false, running: false };
      return was;
    },
    async start(id) {
      manager.asked.push(`start ${id}`);
      requireInstalled(manager, id);
    },
    async stop(id) {
      manager.asked.push(`stop ${id}`);
      requireInstalled(manager, id);
    },
    async restart(id) {
      manager.asked.push(`restart ${id}`);
      requireInstalled(manager, id);
    },
    async status(id): Promise<ServiceStatus> {
      return { id, definition: 'the-definition', ...manager.state };
    },
  };
  return manager;
}

function requireInstalled(manager: RecordingServiceManager, id: string): void {
  if (!manager.state.installed) throw new ServiceNotInstalledError(id);
}
