import type { JSX } from 'solid-js';

/** A view the command palette goes to: the rail's label and path, and its icon. */
export interface AppDestination {
  readonly label: string;
  readonly path: string;
  readonly icon?: (props: { size?: number | string }) => JSX.Element;
}
