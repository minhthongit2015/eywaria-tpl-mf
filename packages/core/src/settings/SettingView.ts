import type { SettingContributionView } from './SettingContributionView';

/** One declared setting: its value, the layer that decided it, and what every layer said. */
export interface SettingView {
  /** Dotted: `control.port`. */
  readonly path: string;
  readonly description: string;
  readonly kind: 'string' | 'number' | 'boolean' | 'choice' | 'list' | 'record' | 'json';
  readonly choices?: readonly string[];
  /** Shown as set, never in full. */
  readonly secret: boolean;
  /** Read once, when the daemon starts: a change waits for a restart. Present only when true. */
  readonly requiresRestart?: true;
  /**
   * Saved, and not in use yet: a start-only setting whose value now differs from the one the running
   * daemon read when it started. Present only when true; a restart clears it.
   */
  readonly waitsForRestart?: true;
  readonly value: unknown;
  /** The highest layer that said something; absent when only the declaration did. */
  readonly decidedBy?: string;
  readonly contributions: readonly SettingContributionView[];
}
