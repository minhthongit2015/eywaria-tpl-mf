import type { Accessor, JSX } from 'solid-js';
import type { DaemonState, EywariaTplMfControl } from '@eywaria-tpl-mf/core';

/**
 * What this product's daemon serves, drawn on the board between the link to Eywaria and the machine
 * strip - **the one place an app puts its own work on the home view**: the things its daemon keeps
 * running, each with its lamp and the one action that changes it. The template's daemon serves
 * nothing of its own yet, so the board shows the link and the machine strip only; Eywaria Station's
 * is the rack of entities it hosts.
 */
export function ProductBoard(props: {
  readonly state: Accessor<DaemonState>;
  readonly control: EywariaTplMfControl;
}): JSX.Element {
  // Unread until the app draws its own work here: the signature is the seam it fills.
  void props;
  return null;
}
