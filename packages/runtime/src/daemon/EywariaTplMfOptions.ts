import type { AppHome } from '@eywaria-libs/app-platform/home';
import type { SettingsDocument } from '@eywaria-libs/app-platform/settings';
import type { ToolchainProvisioner } from '@eywaria-libs/app-platform/toolchain';
import type { DaemonService } from './DaemonService';

/** How a daemon is started. Every field is optional; the CLI's `start` fills them from its flags. */
export interface EywariaTplMfOptions {
  /** Default: `appHome()`. */
  readonly home?: AppHome;
  /** The workspace whose `.eywaria/<app-id>.json` is a settings layer. */
  readonly workspaceRoot?: string;
  /** Settings the command line set: `{ control: { port: 4470 } }`. */
  readonly flags?: SettingsDocument;
  readonly env?: Readonly<Record<string, string | undefined>>;
  /** Required to listen beyond loopback; the token is still required there. */
  readonly exposeBeyondLoopback?: boolean;
  /** The built web face it serves at `/`. Default: found beside the running bundle or in the project. */
  readonly webRoot?: string;
  /** Development servers that proxy to this daemon, whose pages may hold a session. */
  readonly allowedOrigins?: readonly string[];
  /** Default: `composeDaemonServices()`. */
  readonly services?: readonly DaemonService[];
  /** Default: app-platform's, which downloads from the publisher. */
  readonly toolchainProvisioner?: ToolchainProvisioner;
}
