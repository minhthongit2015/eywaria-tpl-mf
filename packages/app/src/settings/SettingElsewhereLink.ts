/** One thing a setting's value holds, and the address of the place where it is changed. */
export interface SettingElsewhereLink {
  /** The thing as the reader knows it - an entity's name. */
  readonly label: string;
  readonly href: string;
}
