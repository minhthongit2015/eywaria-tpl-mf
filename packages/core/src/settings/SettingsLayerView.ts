/** One layer the daemon reads settings from, lowest first. */
export interface SettingsLayerView {
  /** `defaults`, `user`, `workspace`, `env`, `flags`. */
  readonly id: string;
  readonly source: string;
  /** Whether a face may write to it - the person's file and the workspace's file. */
  readonly writable: boolean;
}
