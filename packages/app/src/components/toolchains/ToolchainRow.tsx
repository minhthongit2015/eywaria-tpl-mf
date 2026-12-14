import { Show, createSignal, type Accessor, type JSX } from 'solid-js';
import {
  Box,
  Button,
  Code,
  LinearProgress,
  ListItem,
  StatusMark,
  Typography,
} from '@eywaria-libs/ui-library';
import {
  TOOLCHAIN_STATUS,
  type EywariaTplMfControl,
  type ToolchainState,
} from '@eywaria-tpl-mf/core';
import { failureMessageOf } from '../../presentation/failureMessageOf';
import { presentToolchainStatus } from '../../presentation/presentToolchainStatus';
import { BREATHING_LAMP_CLASS } from '../board/BREATHING_LAMP_CLASS';

/**
 * One toolchain as a row of the rack - the same kind of row as what the board hosts (lamp, name, state
 * word, the one action that changes it), because both answer "is this thing on this machine ready?".
 * Installing shows the daemon's own progress as it downloads, verifies and unpacks: determinate when
 * it announces a fraction, running otherwise. Where it comes from and its executable are what a
 * person checks once, so they sit under the name, in the face a copied path is read in.
 */
export function ToolchainRow(props: {
  readonly toolchain: Accessor<ToolchainState>;
  readonly control: EywariaTplMfControl;
}): JSX.Element {
  const [failure, setFailure] = createSignal<string>();
  const status = () => presentToolchainStatus(props.toolchain().status);
  const working = () => props.toolchain().status === TOOLCHAIN_STATUS.WORKING;
  const installable = () =>
    props.toolchain().status === TOOLCHAIN_STATUS.MISSING ||
    props.toolchain().status === TOOLCHAIN_STATUS.FAILED;
  const percent = () => {
    const progress = props.toolchain().progress;
    return progress?.received !== undefined && progress.total
      ? (progress.received / progress.total) * 100
      : undefined;
  };
  const ensure = async (): Promise<void> => {
    setFailure(undefined);
    try {
      await props.control.ensureToolchain(props.toolchain().id);
    } catch (error) {
      setFailure(failureMessageOf(error));
    }
  };
  const origin = () =>
    props.toolchain().source === 'provisioned' ? 'Installed by this app' : 'This machine';
  return (
    <ListItem divider alignItems="flex-start" sx={{ display: 'block', py: 1.5 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr) auto',
            md: 'minmax(0, 2fr) minmax(0, 1.4fr) auto',
          },
          alignItems: 'center',
          columnGap: 2,
          rowGap: 0.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" component="h2">
            {props.toolchain().displayName}
          </Typography>
          <Show
            when={props.toolchain().version}
            fallback={
              <Typography variant="caption" color="textSecondary">
                <Code>{props.toolchain().id}</Code>
              </Typography>
            }
          >
            {(version) => (
              <Typography variant="caption" color="textSecondary">
                {version()} · {origin()}
              </Typography>
            )}
          </Show>
        </Box>
        <Box sx={{ gridColumn: { xs: '1 / 2', md: 'auto' }, gridRow: { xs: '2', md: 'auto' } }}>
          {/* Quiet: the word reads second to the name, the glyph keeps the state's shape and colour
              (Art Bible pillar 2). A bold tone-coloured word outranked the name on every row.
              At the md mark size the lamp column leads the row by hue (Art Bible § Palette Logic). */}
          <StatusMark
            variant="quiet"
            mark="glyph"
            markSize="md"
            tone={status().tone}
            label={status().label}
            classes={working() ? { glyph: BREATHING_LAMP_CLASS } : undefined}
          />
        </Box>
        <Box sx={{ gridRow: { xs: '1 / 3', md: 'auto' } }}>
          <Show when={installable()}>
            <Button variant="contained" size="sm" onClick={() => void ensure()}>
              Install
            </Button>
          </Show>
        </Box>
      </Box>
      <Show when={working()}>
        {/* In the working state's own tone, as its mark is (Art Bible § Palette Logic). */}
        <LinearProgress
          color="warning"
          variant={percent() === undefined ? 'indeterminate' : 'determinate'}
          value={percent()}
          sx={{ mt: 1 }}
        />
        <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.5 }}>
          {props.toolchain().progress?.message}
        </Typography>
      </Show>
      <Show when={props.toolchain().executable}>
        {(executable) => (
          <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.5 }}>
            <Code breakAnywhere>{executable()}</Code>
          </Typography>
        )}
      </Show>
      <Show
        when={
          failure() ??
          (props.toolchain().status === TOOLCHAIN_STATUS.FAILED
            ? props.toolchain().progress?.message
            : undefined)
        }
      >
        {(message) => (
          <Box role="alert" sx={{ mt: 0.5 }}>
            <Typography variant="body2" color="error">
              {message()}
            </Typography>
          </Box>
        )}
      </Show>
    </ListItem>
  );
}
