import { Box, IconButton, Typography, scrollNetworkOf } from '@eywaria-libs/ui-library';
import { BiRegularChevronDown } from '@eywaria-libs/icons/bi';
import {
  Show,
  createEffect,
  createSignal,
  createUniqueId,
  on,
  onCleanup,
  onMount,
  type JSX,
} from 'solid-js';

/**
 * The link band's sentence - why the link is down, or what it is waiting for - kept to one line
 * under the wire, with a disclosure that shows all of it. The band is read first but is not the
 * board's subject: wrapped, a refusal ran to two lines at 1440 and four at 390, and became the
 * largest text on Home and its LCP element, ahead of the rack it explains (measured 2026-11-18).
 * The lamp and word above already say the state at a glance; the sentence is the second read. The
 * disclosure appears only when the line is cut, so a sentence that fits has no control.
 */
export function LinkDetail(props: { readonly text: string }): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const [cut, setCut] = createSignal(false);
  const id = createUniqueId();
  /** Holds the sentence; the sentence itself is its first child, which is what gets cut. */
  let holder: HTMLElement | undefined;
  const measure = (): void => {
    const line = holder?.firstElementChild;
    if (line instanceof HTMLElement && !open()) setCut(line.scrollWidth > line.clientWidth);
  };
  onMount(() => {
    if (holder === undefined) return;
    // The document's scroll network holds the one observer every component of the page shares.
    onCleanup(scrollNetworkOf(document).watchSize(holder, measure));
  });
  createEffect(on(() => props.text, measure, { defer: true }));
  return (
    <Box sx={{ mt: 1, display: 'flex', alignItems: 'flex-start', gap: 0.5, minWidth: 0 }}>
      <Box
        ref={(element: HTMLElement) => (holder = element)}
        id={id}
        title={open() ? undefined : props.text}
        sx={{ flex: 1, minWidth: 0, pt: 0.5 }}
      >
        <Typography variant="body2" color="textSecondary" noWrap={!open()}>
          {props.text}
        </Typography>
      </Box>
      <Show when={cut() || open()}>
        <IconButton
          size="sm"
          aria-label="Details for the connection to Eywaria"
          aria-expanded={open()}
          aria-controls={id}
          onClick={() => setOpen(!open())}
        >
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              transform: open() ? 'rotate(180deg)' : 'none',
              '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 150ms' },
            }}
          >
            <BiRegularChevronDown />
          </Box>
        </IconButton>
      </Show>
    </Box>
  );
}
