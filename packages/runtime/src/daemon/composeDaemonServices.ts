import { EywariaConnectionService } from '../eywaria/EywariaConnectionService';
import type { DaemonService } from './DaemonService';

/**
 * The services the daemon runs, in start order - **where an app adds what its daemon does**.
 *
 * Each one is given the same context (settings, the state store, toolchains, the daemon's control)
 * and writes what it does to the store, from which every face draws. A capability a face calls is
 * also a method on `EywariaTplMfControl`; a service is what runs between those calls.
 */
export function composeDaemonServices(): DaemonService[] {
  return [new EywariaConnectionService()];
}
