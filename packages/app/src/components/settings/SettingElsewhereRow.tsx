import { For, type JSX } from 'solid-js';
import { Chip, HitAreaReach, Link, Stack, hitAreaClass } from '@eywaria-libs/ui-library';
import { AppLink } from '@eywaria-libs/ui-prebuilt/infrastructure';
import {
  SettingRow,
  type SettingDefinition,
  type SettingsStore,
} from '@eywaria-libs/ui-prebuilt/patterns';
import type { SettingView } from '@eywaria-tpl-mf/core';
import { describeLayer } from '../../presentation/describeLayer';
import type { SettingAdjustedElsewhere } from '../../settings/SettingAdjustedElsewhere';

/**
 * A setting changed on another view, as one more row of Settings: the same `SettingRow`, a button
 * to that view where a chooser would be, and - because Settings is the layer editor - each layer
 * that holds it as a chip, followed by a link to every thing that layer's value holds. The values
 * themselves are not shown or edited here; they are read and changed beside what they decide.
 */
export function SettingElsewhereRow(props: {
  readonly setting: SettingView;
  readonly elsewhere: SettingAdjustedElsewhere;
  readonly definition: SettingDefinition;
  readonly store: SettingsStore;
}): JSX.Element {
  const held = () =>
    props.setting.contributions
      .filter((each) => each.layer !== 'defaults')
      .map((each) => ({ layer: each.layer, links: props.elsewhere.linksOf(each.value) }))
      .filter((each) => each.links.length > 0);
  return (
    <SettingRow
      setting={props.definition}
      store={props.store}
      showId={false}
      note={
        <Stack component="span" spacing={0.75}>
          <For each={held()}>
            {(each) => (
              <Stack
                component="span"
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{ flexWrap: 'wrap', rowGap: 0.5 }}
              >
                <Chip size="sm" variant="outlined" label={`Set in ${describeLayer(each.layer)}`} />
                <For each={each.links}>
                  {(link) => (
                    <Link
                      component={AppLink}
                      href={link.href}
                      variant="caption"
                      underline="hover"
                      // A list of destinations, not words in a sentence, so the inline exceptions
                      // of WCAG 2.5.5 and 2.5.8 do not apply. Each link is a 24 px box (the negative
                      // margin gives the 4 px back, so the row and its wrapped lines do not move)
                      // with the family's 44 px hit area around it; a link after a link reaches
                      // from its own start edges, so none covers its neighbour.
                      class={hitAreaClass}
                      sx={{
                        position: 'relative',
                        display: 'inline-block',
                        lineHeight: '24px',
                        my: '-2px',
                      }}
                      aria-label={`Open ${link.label} on ${props.elsewhere.view}`}
                    >
                      {link.label}
                      <HitAreaReach />
                    </Link>
                  )}
                </For>
              </Stack>
            )}
          </For>
        </Stack>
      }
    />
  );
}
