import type { SettingsDocument } from '@eywaria-libs/app-platform/settings';

/** What the daemon's settings are read from besides the home. */
export interface OpenEywariaTplMfSettingsOptions {
  /** The workspace whose `.eywaria/<app-id>.json` is a layer; absent, there is no workspace layer. */
  readonly workspaceRoot?: string;
  /** What the command line set, as a document: `{ control: { port: 4470 } }`. */
  readonly flags?: SettingsDocument;
  readonly env?: Readonly<Record<string, string | undefined>>;
}
