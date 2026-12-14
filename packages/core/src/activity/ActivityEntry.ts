import type { ActivityLevel } from './ACTIVITY_LEVEL';

/** One thing the daemon did or saw, as the Activity page and the terminal view list it. */
export interface ActivityEntry {
  readonly id: number;
  /** ISO 8601. */
  readonly at: string;
  readonly level: ActivityLevel;
  /** Which part of the daemon said it: `daemon`, `eywaria`, `toolchains`, `settings`. */
  readonly source: string;
  readonly message: string;
}
