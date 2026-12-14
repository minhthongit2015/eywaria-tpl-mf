import type { EywariaTplMfErrorCode } from './EYWARIA_TPL_MF_ERROR_CODE';

/**
 * What the daemon throws when it refuses a face's request.
 *
 * It carries LiteRPC's operator-facing contract structurally (`operatorMessage`, `operatorCode`,
 * `retryable`), so the control endpoint forwards its sentence and its code to the face - a plain
 * `Error` would arrive as "RPC request failed", which tells the person nothing. Only a sentence
 * written for the person goes into it; whatever caused the refusal stays on this side as `cause`.
 */
export class EywariaTplMfFailure extends Error {
  readonly code: EywariaTplMfErrorCode;
  readonly retryable = false;
  readonly operatorMessage: string;
  readonly operatorCode: EywariaTplMfErrorCode;

  constructor(
    code: EywariaTplMfErrorCode,
    message: string,
    options: { readonly cause?: unknown } = {},
  ) {
    super(message, ...(options.cause === undefined ? [] : [{ cause: options.cause }]));
    this.name = 'EywariaTplMfFailure';
    this.code = code;
    this.operatorMessage = message;
    this.operatorCode = code;
  }
}
