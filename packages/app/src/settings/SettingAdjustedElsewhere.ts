import type { SettingElsewhereLink } from './SettingElsewhereLink';

/**
 * A setting a person changes on another view, beside what it decides - so Settings, the layer
 * editor, offers no chooser for it: it names the layers that hold it and links to that place.
 * A chooser on a page named for a category of value, away from its subject, is the defect this
 * prevents (adjustment-adjacency); the layers are still Settings' to show, because which file says
 * what is the question Settings answers.
 */
export interface SettingAdjustedElsewhere {
  /** What the setting is for and where it is changed, in the reader's words. */
  readonly description: string;
  /** The view it is changed on, as the navigation names it. */
  readonly view: string;
  /** That view's address. */
  readonly href: string;
  /** One link per thing one layer's value holds, each to where that thing is changed. */
  readonly linksOf: (value: unknown) => readonly SettingElsewhereLink[];
}
