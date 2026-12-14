import type { DaemonServiceContext } from './DaemonServiceContext';

/**
 * One long-running part of the daemon: started once the control endpoint is up, stopped in the
 * reverse order when the daemon stops. A service reports what it does by writing to the state
 * store; it never talks to a face directly.
 *
 * A service that keeps data about a person keeps it keyed by the Eywaria principal id the server
 * attached to the call (`principalId`, from `currentCaller()`) - never by an email address or an id a
 * face sent, and never in a table of people of its own: the account, its address and its sign-in are
 * the server's, and the faces only draw them. Every security step (hashing, tokens, mail, provider
 * exchanges) stays here or on the server; no face holds one.
 */
export interface DaemonService {
  /** Short and stable, for the activity log: `eywaria`, `toolchains`. */
  readonly id: string;
  /** Resolves once the service is running - not once its work is done. */
  start(context: DaemonServiceContext): Promise<void>;
  stop(): Promise<void>;
}
