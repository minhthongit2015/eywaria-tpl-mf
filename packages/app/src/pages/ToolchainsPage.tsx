import { Index, type Component } from 'solid-js';
import { Card, List } from '@eywaria-libs/ui-library';
import { PageHeader, PageStack } from '@eywaria-libs/ui-prebuilt/patterns';
import { DaemonGate } from '../components/DaemonGate';
import { ToolchainRow } from '../components/toolchains/ToolchainRow';

/**
 * Who arrives: someone checking that what the daemon runs things with is on this machine, or
 * installing what is not - usually from the board's Toolchains tile. They want, per toolchain: is it
 * ready, which version and from where, and when it is missing, the one action that installs it,
 * visibly progressing. One rack of rows, the board's own kind of row.
 */
const ToolchainsPage: Component = () => (
  <PageStack>
    <PageHeader
      variant="compact"
      titleTypographyProps={{ variant: 'h5' }}
      title="Toolchains"
      description="The machine’s own copy when it is good enough; otherwise installed into this app’s folder the first time something needs it."
    />
    <DaemonGate>
      {(state, control) => (
        <Card variant="outlined">
          <List disablePadding aria-label="Toolchains">
            <Index each={state().toolchains}>
              {(toolchain) => <ToolchainRow toolchain={toolchain} control={control} />}
            </Index>
          </List>
        </Card>
      )}
    </DaemonGate>
  </PageStack>
);

export default ToolchainsPage;
