import { Show, type Accessor, type JSX } from 'solid-js';
import { Box, Card, CardContent, Code, StatusMark, Typography } from '@eywaria-libs/ui-library';
import type { DaemonState } from '@eywaria-tpl-mf/core';
import { presentEywariaStatus } from '../../presentation/presentEywariaStatus';
import { BREATHING_LAMP_CLASS } from './BREATHING_LAMP_CLASS';
import { LinkDetail } from './LinkDetail';

/**
 * The board's first line: this machine, the wire to Eywaria, and Eywaria - the wire carries the
 * connection's state as a lamp and a word, and the daemon's own sentence sits under it when there
 * is one (why it was refused, why it is not connecting). It answers "is this app connected?"
 * before anything else on the page, which is the first half of the reader's glance - read first,
 * but not the board's subject (the rack is): one line at every width, the endpoints either side of
 * the wire, and the sentence kept to a line of its own (`LinkDetail`). Stacked below sm, the band
 * took 252 of 844 px at 390 and pushed the rack's rows under the fold (measured 2026-11-18).
 */
export function LinkBand(props: { readonly state: Accessor<DaemonState> }): JSX.Element {
  const status = () => presentEywariaStatus(props.state().eywaria.status);
  const wireColor = () => (status().tone === 'neutral' ? 'divider' : `${status().tone}.main`);
  return (
    <Card variant="outlined" component="section" aria-label="Connection to Eywaria">
      <CardContent>
        <Box
          sx={{
            display: 'grid',
            // On a phone the two ends share a row and the wire with its status takes the next: in
            // one row the middle column shrank below its own mark, which then ran into a long id
            // (measured 2026-11-19 at 390 with "eywaria-station-test"). From sm it is one row, the
            // middle column at least its own content.
            gridTemplateColumns: {
              xs: 'auto minmax(0, 1fr)',
              sm: 'auto minmax(max-content, 1fr) auto',
            },
            gridTemplateAreas: {
              xs: '"machine eywaria" "wire wire"',
              sm: '"machine wire eywaria"',
            },
            alignItems: 'center',
            columnGap: { xs: 1, sm: 2 },
            rowGap: 1,
          }}
        >
          <Box sx={{ gridArea: 'machine' }}>
            <Typography variant="subtitle2" component="p">
              This machine
            </Typography>
            <Typography variant="caption" color="textSecondary">
              daemon <Code>{props.state().version}</Code>
            </Typography>
          </Box>
          <Box
            sx={{ gridArea: 'wire', display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}
          >
            <Box aria-hidden="true" sx={{ flex: 1, height: '2px', bgcolor: wireColor() }} />
            <StatusMark
              tone={status().tone}
              label={status().label}
              classes={status().tone === 'warning' ? { glyph: BREATHING_LAMP_CLASS } : undefined}
            />
            <Box aria-hidden="true" sx={{ flex: 1, height: '2px', bgcolor: wireColor() }} />
          </Box>
          <Box
            sx={{ gridArea: 'eywaria', textAlign: 'right', minWidth: 0, overflowWrap: 'anywhere' }}
          >
            <Typography variant="subtitle2" component="p">
              Eywaria
            </Typography>
            <Typography variant="caption" color="textSecondary">
              as <Code>{props.state().eywaria.eywarianId}</Code>
            </Typography>
          </Box>
        </Box>
        <Show when={props.state().eywaria.detail}>
          {(detail) => <LinkDetail text={detail()} />}
        </Show>
      </CardContent>
    </Card>
  );
}
