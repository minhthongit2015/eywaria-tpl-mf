import type { AppHome } from '@eywaria-libs/app-platform/home';
import type { ServiceManager } from '@eywaria-libs/app-platform/service';

/** What every command is given. */
export interface CliServices {
  readonly home: AppHome;
  /** The workspace whose `.eywaria/<app-id>.json` is a settings layer: where the CLI was run. */
  readonly workspaceRoot: string;
  /** The operating system's service manager `service` talks to. Default: this platform's; a test passes its own. */
  readonly serviceManager?: ServiceManager;
}
