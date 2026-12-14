import { Show, type JSX } from 'solid-js';
import {
  Box,
  Card,
  CardActionArea,
  Code,
  ListItemText,
  css,
  type Theme,
} from '@eywaria-libs/ui-library';

/** A tile's line is a summary: two lines at most, so four tiles in a row stay one height. */
const TWO_LINES_CLASS = css({
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
});

/**
 * The tile's whole face: every tile of a row is stretched to the tallest one, so the link, its hover
 * and its focus ring fill the card rather than stopping at its own content.
 */
const TILE_FACE = (theme: Theme) => ({
  display: 'block',
  height: '100%',
  padding: theme.spacing(1, 2),
  '&:hover': { backgroundColor: theme.palette.action.hover },
});

/**
 * One tile of the board's machine strip: what a machine view is called and the one line of truth it
 * would open with, the whole tile a link to that view. A tile with no `href` is read, not followed.
 */
export function MachineTile(props: {
  readonly title: string;
  readonly line: JSX.Element;
  readonly href?: string;
  readonly mono?: JSX.Element;
}): JSX.Element {
  const body = (
    <ListItemText
      primary={props.title}
      secondary={
        <>
          <span class={TWO_LINES_CLASS}>{props.line}</span>
          <Show when={props.mono}>
            {(mono) => (
              <Box component="span" sx={{ display: 'block', mt: 0.5 }}>
                <Code breakAnywhere>{mono()}</Code>
              </Box>
            )}
          </Show>
        </>
      }
    />
  );
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      {/*
        A card, not a list row: a ListItemButton draws its own `<li>` around the link, which stops
        at the content's height - its hover then painted a block that ended above the card's foot
        whenever a neighbour made the row taller.
      */}
      <Show
        when={props.href}
        fallback={<Box sx={(theme: Theme) => ({ ...TILE_FACE(theme), '&:hover': {} })}>{body}</Box>}
      >
        {(href) => (
          <CardActionArea component="a" href={href()} sx={TILE_FACE}>
            {body}
          </CardActionArea>
        )}
      </Show>
    </Card>
  );
}
