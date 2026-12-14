import { CliError } from '@eywaria-libs/cli-kit';
import {
  InvalidServiceSpecError,
  ServiceCommandFailedError,
  ServiceNotInstalledError,
  UnsupportedServicePlatformError,
} from '@eywaria-libs/app-platform/service';
import { EYWARIA_TPL_MF_EXIT_CODE } from './EYWARIA_TPL_MF_EXIT_CODE';

/**
 * What the operating system's service manager refuses, as an expected failure of `service`: its
 * sentence - the tool's own words, which is what a person searches for - and what to do, never a
 * stack. Given to the CLI beside the daemon's refusals (`expectedError`), so every `service`
 * command answers the same way.
 */
export function serviceFailureAsCliError(error: unknown): CliError | undefined {
  const code = EYWARIA_TPL_MF_EXIT_CODE.SERVICE_REFUSED;
  if (error instanceof ServiceNotInstalledError)
    return new CliError(code, error.message, 'install it first: service install');
  if (error instanceof ServiceCommandFailedError) return new CliError(code, error.message);
  if (error instanceof InvalidServiceSpecError || error instanceof UnsupportedServicePlatformError)
    return new CliError(code, error.message);
  return undefined;
}
