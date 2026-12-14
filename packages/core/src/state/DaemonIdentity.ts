/** What a daemon is and where it answers - fixed for the life of the process. */
export interface DaemonIdentity {
  readonly appId: string;
  readonly version: string;
  readonly pid: number;
  readonly startedAt: string;
  /** The control socket: `ws://127.0.0.1:<port>/control`. */
  readonly controlUrl: string;
  /** The web face it serves: `http://127.0.0.1:<port>/`. */
  readonly webUrl: string;
}
