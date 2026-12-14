import type { EywariaTplMfControl } from '@eywaria-tpl-mf/core';
import type { CliServices } from '../CliServices';
import { connectToDaemon } from './connectToDaemon';

/**
 * Runs `use` against the daemon when one runs, and answers `absent` when none does - for what must
 * never start one, such as a completer asked on every Tab press.
 */
export async function withRunningDaemon<T>(
  services: CliServices,
  absent: T,
  use: (control: EywariaTplMfControl) => Promise<T>,
): Promise<T> {
  const connection = await connectToDaemon(services.home);
  if (!connection) return absent;
  try {
    return await use(connection.remote);
  } finally {
    connection.close();
  }
}
