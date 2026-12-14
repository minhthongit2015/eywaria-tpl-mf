/**
 * The sentence a refusal carries, for the person to read. The daemon's refusals cross the control
 * socket as errors whose message was written for a person (`EywariaTplMfFailure`); anything else
 * is shown as it reads.
 */
export function failureMessageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
