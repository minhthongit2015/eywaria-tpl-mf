/**
 * The exit codes this CLI adds above cli-kit's own (`0` ok, `1` a fault, `2` usage, `130`
 * cancelled), so a script tells one outcome from another without reading a sentence.
 */
export const EYWARIA_TPL_MF_EXIT_CODE = Object.freeze({
  /** `status`: no daemon runs. */
  NOT_RUNNING: 3,
  /** The daemon understood the request and refused it; stderr says why and what to do. */
  REFUSED: 4,
  /** `service`: the operating system's service manager refused, or the service is not installed. */
  SERVICE_REFUSED: 5,
} as const);
