import { materializeAPI } from '@eywaria/eywaria-core/communication/api';
import type { DaemonState, EywariaTplMfControl } from '@eywaria-tpl-mf/core';

/**
 * What this app offers the rest of the Eywaria ecosystem through `eywarian.api`: the daemon's
 * state, under a `daemon` branch so the contract grows by module instead of flattening every
 * capability onto one object. A capability another eywarian should call is added here, backed by
 * the daemon's control.
 */
export interface EywariaTplMfEywarianAPI {
  daemon: {
    status(): Promise<DaemonState>;
  };
}

/*
  materializeAPI, not APIProxy.wrap: this definition is registered across LiteRPC, whose walk reads
  a value's own enumerable properties only. Methods on a prototype
  arrive as nothing - the app registers, resolves and offers nothing, with nothing reporting it.
  See `eywaria/technical-docs/architecture/live-objects-over-literpc.md`.
*/
export function createEywariaTplMfEywarianAPI(
  control: Pick<EywariaTplMfControl, 'status'>,
): EywariaTplMfEywarianAPI {
  return materializeAPI<EywariaTplMfEywarianAPI>({
    daemon: {
      status: () => control.status(),
    },
  });
}
