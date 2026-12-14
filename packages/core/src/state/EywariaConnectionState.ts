import type { EywariaConnectionStatus } from './EYWARIA_CONNECTION_STATUS';

/** The daemon's connection to Eywaria, as a face shows it. */
export interface EywariaConnectionState {
  readonly status: EywariaConnectionStatus;
  /** The id it signs in and registers as. */
  readonly eywarianId: string;
  /** The last thing the connection said about itself - "waiting for the server", a refusal. */
  readonly detail?: string;
  /** When it entered this status (ISO 8601). */
  readonly since: string;
}
