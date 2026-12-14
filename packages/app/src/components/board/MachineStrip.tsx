import type { Accessor, JSX } from 'solid-js';
import { Box, Typography } from '@eywaria-libs/ui-library';
import { TOOLCHAIN_STATUS, type DaemonState } from '@eywaria-tpl-mf/core';
import { APP_ROUTES } from '../../routing/APP_ROUTES';
import { MachineTile } from './MachineTile';

/**
 * The board's last band: the machine views one step away, each with the line it would open with -
 * what is not ready, the last thing the daemon did, where settings come from - and the daemon's own
 * particulars (version, since when, the address its web face answers on, for reaching it from
 * another machine). Read, rarely needed, never in the way of what the board is for.
 */
export function MachineStrip(props: { readonly state: Accessor<DaemonState> }): JSX.Element {
  const notReady = () =>
    props.state().toolchains.filter((each) => each.status !== TOOLCHAIN_STATUS.READY);
  const last = () => props.state().activity.at(-1);
  return (
    <Box component="section" aria-label="Machine">
      <Typography
        variant="overline"
        component="h2"
        color="textSecondary"
        sx={{ display: 'block', mb: 1 }}
      >
        Machine
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
          gap: 1.5,
        }}
      >
        <MachineTile
          title="Toolchains"
          href={APP_ROUTES.toolchains}
          line={
            notReady().length === 0
              ? 'All ready'
              : `Not ready: ${notReady()
                  .map((each) => each.displayName)
                  .join(', ')}`
          }
        />
        <MachineTile
          title="Activity"
          href={APP_ROUTES.activity}
          line={last() === undefined ? 'Nothing has happened yet' : `Last: ${last()?.message}`}
        />
        <MachineTile
          title="Settings"
          href={APP_ROUTES.settings}
          line="Each value, and the layer that decided it"
        />
        <MachineTile
          title={`Daemon ${props.state().version}`}
          line={`Process ${props.state().pid}, since ${new Date(props.state().startedAt).toLocaleString()}`}
          mono={props.state().webUrl}
        />
      </Box>
    </Box>
  );
}
