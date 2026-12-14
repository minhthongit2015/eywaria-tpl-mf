import type { WorkbenchCommand } from '@eywaria-libs/ui-prebuilt/layouts/workbench';
import type { Accessor } from 'solid-js';

/** The template's daemon offers nothing of its own yet: no commands. */
const NONE: readonly WorkbenchCommand[] = Object.freeze([]);

/**
 * **The product's own acts, for the command palette** - the one place an app adds its commands, as
 * `ProductBoard` is the one place it adds its work to the board. The template's daemon serves nothing
 * of its own yet, so the palette goes to the views only; Eywaria Station's adds hosting a kind,
 * turning an entity on or off, sharing one, installing a toolchain and signing in.
 */
export function useProductCommands(): Accessor<readonly WorkbenchCommand[]> {
  return () => NONE;
}
