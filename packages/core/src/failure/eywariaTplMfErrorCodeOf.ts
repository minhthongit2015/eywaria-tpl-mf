import { EYWARIA_TPL_MF_ERROR_CODE, type EywariaTplMfErrorCode } from './EYWARIA_TPL_MF_ERROR_CODE';

const CODES: ReadonlySet<string> = new Set(Object.values(EYWARIA_TPL_MF_ERROR_CODE));

/**
 * The daemon's refusal code behind a caught value, wherever it was caught: in the daemon it is an
 * `EywariaTplMfFailure`, in a face it is the transport's error carrying the forwarded `code`.
 * `undefined` for anything that is not a refusal of the daemon's - a fault, a dropped socket.
 */
export function eywariaTplMfErrorCodeOf(error: unknown): EywariaTplMfErrorCode | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const code = (error as { readonly code?: unknown }).code;
  return typeof code === 'string' && CODES.has(code) ? (code as EywariaTplMfErrorCode) : undefined;
}
