import {
  For,
  Show,
  createMemo,
  createResource,
  createSignal,
  untrack,
  type Accessor,
  type Component,
} from 'solid-js';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  UnsavedChangesDialog,
  ErrorState,
  LoadingState,
} from '@eywaria-libs/ui-library';
import {
  PageHeader,
  PageStack,
  SectionHeader,
  SettingRow,
  createSettingsStore,
  type SettingDefinition,
  type SettingValue,
  type SettingsStore,
} from '@eywaria-libs/ui-prebuilt/patterns';
import { useOptionalNavigate, useUnsavedGuard } from '@eywaria-libs/ui-prebuilt/infrastructure';
import { SHELL_APP_BAR } from '@eywaria-libs/ui-prebuilt/layouts';
import {
  describeSettingsPlace,
  formatSettingValue,
  type DaemonState,
  type EywariaTplMfControl,
  type SettingsReport,
  type SettingView,
} from '@eywaria-tpl-mf/core';
import { DaemonGate } from '../components/DaemonGate';
import { SettingElsewhereRow } from '../components/settings/SettingElsewhereRow';
import { SettingsRestartNotice } from '../components/settings/SettingsRestartNotice';
import { describeLayer } from '../presentation/describeLayer';
import { failureMessageOf } from '../presentation/failureMessageOf';
import { SETTINGS_ADJUSTED_ELSEWHERE } from '../settings/SETTINGS_ADJUSTED_ELSEWHERE';
import type { SettingAdjustedElsewhere } from '../settings/SettingAdjustedElsewhere';
import { toElsewhereDefinition } from '../settings/toElsewhereDefinition';
import { toSettingDefinition } from '../settings/toSettingDefinition';

/**
 * Who arrives: someone who wants the daemon to behave differently, or wants to know why it behaves
 * as it does. They want, ranked: (1) each setting's value and which layer decided it; (2) to change
 * it in the right place - their own file, or the workspace's that the team shares; (3) to take a
 * value back out of a layer. The list is read again when the daemon announces a settings change,
 * whoever made it (this page, the CLI, a hand edit of the file). A setting the app has a person
 * change on another view (`SETTINGS_ADJUSTED_ELSEWHERE`) gets no chooser here: its row names the
 * layers that hold it and links to where each thing it holds is changed.
 */
const SettingsPage: Component = () => (
  <PageStack>
    <PageHeader
      variant="compact"
      titleTypographyProps={{ variant: 'h5' }}
      title="Settings"
      description="Each setting, the layer that decided it, and where a change is saved."
    />
    <DaemonGate>{(state, control) => <SettingsList state={state} control={control} />}</DaemonGate>
  </PageStack>
);

/** One row of the list: the setting, how its row draws it, and where it is changed when not here. */
interface EditableSetting {
  readonly setting: SettingView;
  readonly definition: SettingDefinition;
  readonly elsewhere?: SettingAdjustedElsewhere;
}

function SettingsList(props: { state: Accessor<DaemonState>; control: EywariaTplMfControl }) {
  const [report] = createResource(
    () => props.state().settingsRevision,
    (): Promise<SettingsReport> => props.control.explainSettings(),
  );
  const [layer, setLayer] = createSignal('user');
  const [failure, setFailure] = createSignal<string>();
  /**
   * What a save left decided by another layer: the value was written where the person chose, and a
   * layer above still decides it here - said, so the row springing back is not read as a lost save.
   */
  const [overridden, setOverridden] = createSignal<readonly string[]>([]);
  const [saving, setSaving] = createSignal(false);

  const navigate = useOptionalNavigate();
  /** Every setting a row draws: a chooser, or - for one changed on another view - a way there. */
  const editable = createMemo(() =>
    (report()?.settings ?? []).flatMap((setting): EditableSetting[] => {
      const elsewhere = SETTINGS_ADJUSTED_ELSEWHERE[setting.path];
      if (elsewhere) {
        const open = (href: string) => navigate?.(href);
        return [
          { setting, definition: toElsewhereDefinition(setting, elsewhere, open), elsewhere },
        ];
      }
      const definition = toSettingDefinition(setting);
      return definition ? [{ setting, definition }] : [];
    }),
  );
  /**
   * Rebuilt whenever the settings change, whoever changed them - this page's own save, the CLI, a
   * hand edit of a file - and the values the person changed and has not saved yet are carried into
   * the new store: a change made somewhere else must not take a draft with it.
   */
  const store = createMemo((previous: SettingsStore | undefined): SettingsStore => {
    const next = createSettingsStore({
      schema: [
        {
          id: 'daemon',
          label: 'Daemon',
          groups: [
            { id: 'all', label: 'All', settings: editable().map((each) => each.definition) },
          ],
        },
      ],
      values: Object.fromEntries(
        editable().map(({ setting }) => [setting.path, setting.value as SettingValue]),
      ),
      commitMode: 'explicit',
    });
    untrack(() => {
      for (const id of previous?.dirtyIds() ?? []) {
        const value = previous?.value(id);
        if (value !== undefined && next.value(id) !== undefined) next.set(id, value);
      }
    });
    return next;
  });
  /**
   * A start-only value the daemon is not using yet (saved, waiting for its restart), or one about to be
   * saved: said once beside Save, with what to do (`SettingsRestartNotice`).
   */
  const restartNoted = () =>
    (report()?.settings ?? []).some((setting) => setting.waitsForRestart === true) ||
    store().restartRequired();
  /** Leaving with changes not saved yet - by the navigation, Back or a reload - asks first. */
  const guard = useUnsavedGuard(() => store().isDirty());

  const save = async (): Promise<boolean> => {
    setSaving(true);
    setFailure(undefined);
    setOverridden([]);
    const target = layer();
    try {
      const decidedAbove: string[] = [];
      // Read every change before the first write, which rebuilds the store.
      const changes = [...store().dirtyIds()].map((id) => [id, store().value(id)] as const);
      for (const [id, value] of changes) {
        const saved = await props.control.setSetting(target, id, value);
        const deciding = saved.contributions.at(-1);
        if (saved.decidedBy !== target && deciding !== undefined) {
          decidedAbove.push(
            `${saved.path} was saved to ${describeLayer(target).toLowerCase()}, and ${describeSettingsPlace(deciding)} still decides it here.`,
          );
        }
      }
      setOverridden(decidedAbove);
      return true;
    } catch (error) {
      setFailure(failureMessageOf(error));
      return false;
    } finally {
      setSaving(false);
    }
  };
  const remove = async (path: string): Promise<void> => {
    setFailure(undefined);
    setOverridden([]);
    try {
      await props.control.unsetSetting(layer(), path);
    } catch (error) {
      setFailure(failureMessageOf(error));
    }
  };
  const said = (setting: SettingView) =>
    setting.contributions.find((each) => each.layer === layer());

  return (
    <Show
      when={report()}
      fallback={
        <Show when={report.error} fallback={<LoadingState label="Reading the settings" />}>
          <ErrorState message={String(report.error)} />
        </Show>
      }
    >
      {(current) => (
        <Box
          sx={{
            display: 'grid',
            gap: 3,
            alignItems: 'start',
            // The rows are the view's subject (Composition record, Settings), and the layer choice,
            // the notes and Save are one group: where a change goes, what the last save said, and the
            // act that saves it. At lg and up the rows take the main column and the group stands
            // beside them, in view while the rows scroll - so a wide window buys height (one column at
            // every width measured 1920 / 390 = 0.67 of the height, 2026-11-18). Below lg the group
            // follows the rows: led by it, a phone's first screen was the layer choice's card and
            // three lines of its file, and the rows' set read 1.09 times the choice's area (2.0
            // asked); and Save, at the end, was a page away from the choice that names where it goes.
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 300px' },
          }}
        >
          <Box
            sx={{
              display: { xs: 'contents', lg: 'flex' },
              flexDirection: 'column',
              gap: 2,
              gridColumn: { lg: 2 },
              gridRow: { lg: 1 },
              // Its offset is what is pinned above it: the shell's app bar, at the height the shell
              // measures and publishes (`SHELL_APP_BAR`), so it follows the bar at every width and
              // never needs a number of its own here. The gutter under the bar is the column's own
              // padding, taken back by the margin so that at rest its first card still lines up with
              // the rows'.
              position: { lg: 'sticky' },
              top: { lg: SHELL_APP_BAR.height },
              mt: { lg: -2 },
              pt: { lg: 2 },
            }}
          >
            <Card variant="outlined" sx={{ order: 2 }}>
              <CardContent>
                <SectionHeader
                  title="Save changes to"
                  subtitle="Your settings follow you to every workspace; the workspace’s are committed with it and shared."
                />
                <Stack direction="row" spacing={2} alignItems="center" sx={{ flexWrap: 'wrap' }}>
                  <ToggleButtonGroup
                    exclusive
                    value={layer()}
                    onChange={(_event, value) => value && setLayer(value as string)}
                  >
                    <For each={current().layers.filter((each) => each.writable)}>
                      {(each) => (
                        <ToggleButton value={each.id}>{describeLayer(each.id)}</ToggleButton>
                      )}
                    </For>
                  </ToggleButtonGroup>
                  <Typography
                    variant="caption"
                    color="textSecondary"
                    sx={{ overflowWrap: 'anywhere' }}
                  >
                    {current().layers.find((each) => each.id === layer())?.source}
                  </Typography>
                </Stack>
              </CardContent>
            </Card>

            <Show
              when={
                failure() !== undefined ||
                overridden().length > 0 ||
                current().issues.length > 0 ||
                restartNoted()
              }
            >
              <Stack spacing={2} sx={{ order: 3 }}>
                <Show when={failure()}>
                  {(message) => <Alert severity="error">{message()}</Alert>}
                </Show>
                <For each={overridden()}>{(note) => <Alert severity="info">{note}</Alert>}</For>
                <SettingsRestartNotice
                  settings={current().settings}
                  pending={store().restartRequired()}
                />
                <For each={current().issues}>
                  {(issue) => <Alert severity="warning">{issue}</Alert>}
                </For>
              </Stack>
            </Show>
            <Stack direction="row" spacing={1} sx={{ order: 4 }}>
              <Button
                variant="contained"
                disabled={!store().isDirty() || saving()}
                onClick={() => void save()}
              >
                Save to {describeLayer(layer())}
              </Button>
              <Button variant="text" disabled={!store().isDirty()} onClick={() => store().revert()}>
                Discard
              </Button>
            </Stack>
          </Box>

          <Card variant="outlined" sx={{ order: 1, gridColumn: { lg: 1 }, gridRow: { lg: 1 } }}>
            <CardContent>
              <Stack spacing={1}>
                <For each={editable()}>
                  {({ setting, definition, elsewhere }) => (
                    <Show
                      when={elsewhere}
                      fallback={
                        <SettingRow
                          setting={definition}
                          store={store()}
                          showId={false}
                          note={
                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              sx={{ flexWrap: 'wrap' }}
                            >
                              <Chip
                                size="sm"
                                variant="outlined"
                                label={`Decided by ${describeLayer(setting.decidedBy)}`}
                              />
                              <Show when={said(setting)}>
                                <Button
                                  size="sm"
                                  variant="text"
                                  onClick={() => void remove(setting.path)}
                                >
                                  Remove from {describeLayer(layer())}
                                </Button>
                              </Show>
                            </Stack>
                          }
                        />
                      }
                    >
                      {(where) => (
                        <SettingElsewhereRow
                          setting={setting}
                          elsewhere={where()}
                          definition={definition}
                          store={store()}
                        />
                      )}
                    </Show>
                  )}
                </For>
                <For
                  each={current().settings.filter(
                    (setting) =>
                      !SETTINGS_ADJUSTED_ELSEWHERE[setting.path] && !toSettingDefinition(setting),
                  )}
                >
                  {(setting) => (
                    <Typography variant="body2">
                      {setting.path}: {formatSettingValue(setting.value)} - set it in the file of
                      its layer, or with the CLI.
                    </Typography>
                  )}
                </For>
              </Stack>
            </CardContent>
          </Card>
          <UnsavedChangesDialog
            open={guard.blocked()}
            busy={saving()}
            summary={
              <>
                Not saved to {describeLayer(layer()).toLowerCase()} yet:{' '}
                {[...store().dirtyIds()].join(', ')}.
              </>
            }
            onSave={() => void save().then((saved) => (saved ? guard.proceed() : guard.stay()))}
            onDiscard={() => {
              store().revert();
              guard.proceed();
            }}
            onStay={guard.stay}
          />
        </Box>
      )}
    </Show>
  );
}

export default SettingsPage;
