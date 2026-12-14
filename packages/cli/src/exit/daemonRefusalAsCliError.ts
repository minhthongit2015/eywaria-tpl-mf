import { CliError } from '@eywaria-libs/cli-kit';
import { eywariaTplMfErrorCodeOf } from '@eywaria-tpl-mf/core';
import { EYWARIA_TPL_MF_EXIT_CODE } from './EYWARIA_TPL_MF_EXIT_CODE';

/**
 * A refusal of the daemon's (`EywariaTplMfFailure` on its side), as an expected failure of the
 * command that met it: its sentence on stderr, exit `REFUSED`, `{ error, exitCode }` under
 * `--json` - never the stack cli-kit prints for a fault. Given to the CLI once (`expectedError`),
 * so every command that reaches the daemon answers a refusal the same way.
 */
export function daemonRefusalAsCliError(error: unknown): CliError | undefined {
  return eywariaTplMfErrorCodeOf(error) !== undefined && error instanceof Error
    ? new CliError(EYWARIA_TPL_MF_EXIT_CODE.REFUSED, error.message)
    : undefined;
}
