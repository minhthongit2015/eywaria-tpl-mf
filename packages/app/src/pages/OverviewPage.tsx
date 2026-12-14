import type { Component } from 'solid-js';
import { PageHeader, PageStack } from '@eywaria-libs/ui-prebuilt/patterns';
import { DaemonGate } from '../components/DaemonGate';
import { LinkBand } from '../components/board/LinkBand';
import { MachineStrip } from '../components/board/MachineStrip';
import { ProductBoard } from '../overview/ProductBoard';

/**
 * The board (the *Station Board* direction of Eywaria Station's Art Bible, shared by this family). Who arrives: the person who just opened the app - from
 * the dock, from `open`, from a bookmark on another machine - for a glance. They want, ranked: (1)
 * is it connected, and is what it serves running; (2) if not, why, beside the thing, with the
 * action that ends it; (3) the machine views, one step away. So: the link band, the product's own
 * work, the machine strip - read top to bottom, the product's part the operated one.
 */
const OverviewPage: Component = () => (
  <PageStack>
    <PageHeader variant="compact" titleTypographyProps={{ variant: 'h5' }} title="This machine" />
    <DaemonGate>
      {(state, control) => (
        <>
          <LinkBand state={state} />
          <ProductBoard state={state} control={control} />
          <MachineStrip state={state} />
        </>
      )}
    </DaemonGate>
  </PageStack>
);

export default OverviewPage;
