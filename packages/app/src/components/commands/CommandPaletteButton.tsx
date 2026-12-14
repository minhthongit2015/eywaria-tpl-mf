import { IconButton } from '@eywaria-libs/ui-library';
import { BiRegularSearch } from '@eywaria-libs/icons/bi';
import { useOptionalNavigate } from '@eywaria-libs/ui-prebuilt/infrastructure';
import {
  WorkbenchCommandPalette,
  type WorkbenchCommand,
} from '@eywaria-libs/ui-prebuilt/layouts/workbench';
import { createMemo, createSignal, onCleanup, onMount, type Accessor, type JSX } from 'solid-js';
import type { AppDestination } from './AppDestination';

/** The chord as the person's platform writes it. */
const CHORD =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl+K';

/**
 * The command palette: every view and every act of the app, found by typing part of its name -
 * opened with Mod+K (and the family palette's Mod+Shift+P) from anywhere, or this button in the
 * shell's bar. A view is one chord and a few letters away instead of a trip to the rail (or the phone's
 * drawer), and the product's acts (`commands`) are one act from any view: each act a person would
 * otherwise have to go to, find and press (KEY-04, the long tail).
 *
 * It is the family's palette (`WorkbenchCommandPalette`, on `CommandDialog`, portalled - the overlay
 * foundation), so its keys, its surface and its dismissal are the library's. Mod+K is the universal
 * search key (KEY-02); the page takes it before the browser's own Ctrl+K, only while it has focus.
 */
export function CommandPaletteButton(props: {
  readonly destinations: readonly AppDestination[];
  /** The product's own acts, newest state first. */
  readonly commands?: Accessor<readonly WorkbenchCommand[]>;
}): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const navigate = useOptionalNavigate();
  const go = (path: string): void => {
    if (navigate !== undefined) navigate(path);
    else window.location.assign(path);
  };
  const commands = createMemo((): WorkbenchCommand[] => [
    ...props.destinations.map((destination) => ({
      id: `go:${destination.path}`,
      label: destination.label,
      category: 'Go to',
      keywords: ['go', 'open', 'view', 'page'],
      ...(destination.icon === undefined ? {} : { icon: destination.icon({ size: 16 }) }),
      onSelect: () => go(destination.path),
    })),
    ...(props.commands?.() ?? []),
  ]);
  onMount(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
      if (event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      setOpen(!open());
    };
    window.addEventListener('keydown', onKey);
    onCleanup(() => window.removeEventListener('keydown', onKey));
  });
  return (
    <>
      {/* The frame's tooltip layer shows `data-tooltip` (the name and its chord) on hover and focus. */}
      <IconButton
        size="sm"
        aria-label="Commands"
        data-tooltip={`Commands (${CHORD})`}
        aria-keyshortcuts="Meta+K Control+K"
        aria-haspopup="dialog"
        aria-expanded={open()}
        onClick={() => setOpen(true)}
      >
        <BiRegularSearch />
      </IconButton>
      <WorkbenchCommandPalette
        open={open()}
        onOpenChange={setOpen}
        commands={commands()}
        placeholder="Go to a view, or do something"
        emptyText="No command matches"
        ariaLabel="Commands"
      />
    </>
  );
}
