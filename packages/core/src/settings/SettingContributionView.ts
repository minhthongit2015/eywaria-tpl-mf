/** What one layer says about a setting. `null` is that layer removing what the layers below said. */
export interface SettingContributionView {
  readonly layer: string;
  /** Where a person finds it: a file's path, `environment`, `command line`. */
  readonly source: string;
  readonly value: unknown;
}
